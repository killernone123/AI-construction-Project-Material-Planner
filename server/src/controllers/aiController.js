const ai = require("../config/gemini");
const ProjectModel = require("../models/projectModel");
const TaskModel = require("../models/taskModel");
const MaterialModel = require("../models/materialModel");
const ExpenseModel = require("../models/expenseModel");

const { isValid, isValidObjectId, isValidDate } = require("../utils/validator");

const taskPriority = ["low", "medium", "high"];

const generateJSON = async (prompt) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: prompt,
    config: { responseMimeType: "application/json" },
  });

  return JSON.parse(response.text);
};

const getOwnProject = async (projectId, userId, res) => {
  if (!isValidObjectId(projectId)) {
    res.status(400).json({ msg: "Invalid Project Id" });
    return null;
  }

  let project = await ProjectModel.findById(projectId);
  if (!project) {
    res.status(404).json({ msg: "Project Not Found" });
    return null;
  }

  if (project.managerId.toString() !== userId.toString()) {
    res.status(403).json({ msg: "You can access Only your own project" });
    return null;
  }

  return project;
};

// Generate AI Task Checklist (Manager)
const generateTaskChecklist = async (req, res) => {
  try {
    let data = req.body;
    if (!data || Object.keys(data).length === 0) {
      return res.status(400).json({ msg: "Bad Request! No Data Provided" });
    }

    let { projectId, noOfTasks } = data;
    if (!isValid(projectId)) {
      return res.status(400).json({ msg: "Project Id is Required" });
    }

    if (noOfTasks === undefined) {
      noOfTasks = 8;
    } else {
      noOfTasks = Number(noOfTasks);
    }

    if (!Number.isInteger(noOfTasks) || noOfTasks < 1 || noOfTasks > 15) {
      return res
        .status(400)
        .json({ msg: "Number of Task Must be between 1 and 15" });
    }

    let project = await getOwnProject(projectId, req.userId, res);

    if (!project) return;

    let existingTasks = await TaskModel.find({ project }).limit(50);

    let existingTitles = existingTasks.map((task) => task.title).join(", ");

    const prompt = `
You are an expert construction project manager.

Create a task checklist of ${noOfTasks} tasks for this construction project:

Project Name: ${project.projectName}
Description: ${project.description}
Location: ${project.location}
Budget: Rs. ${project.budget}
Start Date: ${project.startDate.toISOString().split("T")[0]}
End Date: ${project.endDate.toISOString().split("T")[0]}
Current Status: ${project.status}

Tasks that already exist (do not repeat these): ${existingTitles || "None"}

Rules:
1. Tasks must be practical and in the correct construction order.
2. Title must be short (maximum 100 characters).
3. Description must be one or two sentences.
4. Priority must be only one of: low, medium, high.
5. Return only valid JSON.
6. Use exactly this format:

[
  {
    "title": "Task title here",
    "description": "Short description here",
    "priority": "high"
  }
]
`;

    let tasks = await generateJSON(prompt);

    if (!Array.isArray(tasks)) {
      return res.status(400).json({ msg: "AI Response Invalid Format" });
    }

    tasks = tasks
      .slice(0, noOfTasks)
      .map((task) => ({
        title: String(task.title || "")
          .trim()
          .slice(0, 100),
        description: String(task.description || "")
          .trim()
          .slice(0, 500),
        priority: taskPriority.includes(task.priority)
          ? task.priority
          : "medium",
      }))
      .filter((task) => task.title.length >= 3);

    if (tasks.length === 0) {
      return res
        .status(404)
        .json({ msg: "Could Not Generate Tasks, Please Try Again" });
    }

    return res
      .status(200)
      .json({ msg: "AI Task Checklist generated Successfully", tasks });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Save AI Tasks (Manager)
const saveAITasks = async (req, res) => {
  try {
    let data = req.body;
    if (!data || Object.keys(data).length === 0) {
      return res.status(400).json({ msg: "Bad Request! No Data Provided" });
    }

    let { projectId, tasks } = data;

    if (!isValid(projectId)) {
      return res.status(400).json({ msg: "Project Id is Required" });
    }

    if (!Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({ msg: "Tasks are required " });
    }

    if (tasks.length > 20) {
      return res.status(400).json({ msg: "Maximum 20 Tasks Can be saved." });
    }

    for (let task of tasks) {
      if (!isValid(task.title)) {
        return res.status(400).json({ msg: "Task Title is Required" });
      }
      if (task.title.trim().length < 3 || task.title.trim().length > 100) {
        return res
          .status(400)
          .json({ msg: "Task Title must be between 3 to 100 Characters." });
      }

      if (task.description !== undefined) {
        if (
          task.description.trim().length < 25 ||
          task.description.trim().length > 500
        ) {
          return res.status(400).json({
            msg: "Task Description must be between 25 to 500 characters.",
          });
        }
      }

      if (task.priority !== undefined) {
        if (!taskPriority.includes(task.priority)) {
          return res.status(400).json({ msg: "Invalid Priority" });
        }
      }

      if (task.dueDate !== undefined) {
        if (!isValidDate(task.dueDate)) {
          return res.status(400).json({ msg: "Invalid Due Date" });
        }
      }
    }

    let project = await getOwnProject(projectId, req.userId, res);

    if (!project) return;

    let tasksToSave = tasks.map((task) => ({
      projectId,
      managerId: req.userId,
      title: task.title.trim(),
      description: task.description ? task.description.trim() : "",
      priority: task.priority,
      dueDate: task.dueDate,
      isAIGenerated: true,
    }));

    let savedTasks = await TaskModel.insertMany(tasksToSave);
    return res
      .status(201)
      .json({ msg: "AI Tasks Saved Successfully", savedTasks });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Generate AI Project Summary (Manager)
const generateProjectSummary = async (req, res) => {
  try {
    let project = await getOwnProject(req.params.id, req.userId, res);
    if (!project) return;

    let tasksStatusData = await TaskModel.aggregate([
      { $match: { projectId: project._id } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    let taskCount = {
      todo: 0,
      "in-progress": 0,
      completed: 0,
    };

    tasksStatusData.forEach((item) => {
      taskCount[item._id] = item.count;
    });

    let pendingHighTasks = await TaskModel.find({
      projectId: project._id,
      priority: "high",
      status: { $ne: "completed" },
    }).limit(5);

    let totalMaterials = await MaterialModel.countDocuments({
      projectId: project._id,
    });

    let lowStockMaterials = await MaterialModel.find({
      projectId: project._id,
      $expr: { $lte: ["$quantity", "$minStockLevel"] },
    }).limit(5);

    let expenseData = await ExpenseModel.aggregate([
      { $match: { projectId: project._id } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    let totalSpent = expenseData.length > 0 ? expenseData[0].total : 0;

    let today = new Date();
    let daysLeft = Math.ceil((project.endDate - today) / (1000 * 60 * 60 * 24));

    const prompt = `
You are an expert construction project manager.

Write a project summary report for this construction project.

Project Name: ${project.projectName}
Description: ${project.description}
Location: ${project.location}
Status: ${project.status}
Start Date: ${project.startDate.toISOString().split("T")[0]}
End Date: ${project.endDate.toISOString().split("T")[0]}
Days Left: ${daysLeft}

Tasks: ${taskCount.todo} todo, ${taskCount["in-progress"]} in-progress, ${taskCount.completed} completed
Pending high priority tasks: ${pendingHighTasks.map((task) => task.title).join(", ") || "None"}

Materials: ${totalMaterials} total
Low stock materials: ${lowStockMaterials.map((material) => material.materialName).join(", ") || "None"}

Budget: Rs. ${project.budget}
Total Spent: Rs. ${totalSpent}

Rules:
1. Use only the data given above, do not invent numbers.
2. Keep the summary simple and professional.
3. Return only valid JSON.
4. Use exactly this format:

{
  "summary": "A short paragraph about the overall project progress",
  "highlights": ["Point 1", "Point 2"],
  "risks": ["Risk 1", "Risk 2"],
  "nextSteps": ["Step 1", "Step 2", "Step 3"]
}
`;

    let report = await generateJSON(prompt);

    return res
      .status(200)
      .json({ msg: "AI Project Summary Generated Successfully", report });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get AI Budget Insights (Manager)
const getBudgetInsights = async (req, res) => {
  try {
    let project = await getOwnProject(req.params.id, req.userId, res);
    if (!project) return;

    let categoryWise = await ExpenseModel.aggregate([
      { $match: { projectId: project._id } },
      { $group: { _id: "$category", total: { $sum: "$amount" } } },
      { $sort: { total: -1 } },
    ]);

    let totalSpent = categoryWise.reduce((sum, item) => sum + item.total, 0);
    let remainingBudget = project.budget - totalSpent;
    let utilizationPercent =
      Math.round((totalSpent / project.budget) * 10000) / 100;

    let totalDays = project.endDate - project.startDate;
    let passedDays = newDate() - project.startDate;

    let timeElapsedPercent =
      totalDays <= 0
        ? 100
        : Math.min(
            100,
            Math.max(0, Math.round((passedDays / totalDays) * 100)),
          );

    let totalTasks = await TaskModel.countDocuments({ projectId: project._id });
    let completedTasks = await TaskModel.countDocuments({
      projectId: project._id,
      status: "completed",
    });

    let taskCompletionPercent =
      totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    const prompt = `
You are an expert construction cost analyst.

Analyze the budget of this construction project and give insights.

Project Name: ${project.projectName}
Status: ${project.status}
Total Budget: Rs. ${project.budget}
Total Spent: Rs. ${totalSpent}
Remaining Budget: Rs. ${remainingBudget}
Budget Used: ${utilizationPercent}%
Project Time Passed: ${timeElapsedPercent}%
Tasks Completed: ${taskCompletionPercent}%

Category wise expenses:
${categoryWise.map((item) => `${item._id}: Rs. ${item.total}`).join("\n") || "No expenses yet"}

Rules:
1. Use only the data given above, do not invent numbers.
2. Compare budget used with time passed and tasks completed.
3. Suggestions must be practical for a construction site.
4. Return only valid JSON.
5. Use exactly this format:

{
  "overview": "One or two sentences about the budget health",
  "insights": ["Insight 1", "Insight 2", "Insight 3"],
  "risks": ["Risk 1", "Risk 2"],
  "suggestions": ["Suggestion 1", "Suggestion 2", "Suggestion 3"]
}
`;

    let insights = await generateJSON(prompt);

    return res.status(200).json({
      msg: "AI Budget insights Generated Successfully",
      budget: {
        totalBudget: project.budget,
        totalSpent,
        remainingBudget,
        utilizationPercent,
      },
      insights,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

module.exports = {
  generateTaskChecklist,
  saveAITasks,
  generateProjectSummary,
  getBudgetInsights,
};
