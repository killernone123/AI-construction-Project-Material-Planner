const TaskModel = require("../models/taskModel");
const ProjectModel = require("../models/projectModel");

const { isValid, isValidObjectId, isValidDate } = require("../utils/validator");

const taskStatus = ["todo", "in-progress", "completed"];
const taskPriority = ["low", "medium", "high"];

// Add Task (Manager)
const addTask = async (req, res) => {
  try {
    let taskData = req.body;
    if (!taskData || Object.keys(taskData).length === 0) {
      return res.status(400).json({ msg: "Bad Request! No Data Provided" });
    }

    let { projectId, title, description, status, priority, dueDate } = taskData;

    // Project Id Validation
    if (!isValid(projectId)) {
      return res.status(400).json({ msg: "Project Id is Required" });
    }

    if (!isValidObjectId(projectId)) {
      return res.status(400).json({ msg: "Invalid Project Id" });
    }

    let project = await ProjectModel.findById(projectId);

    if (!project) {
      return res.status(404).json({ msg: "Project Not Found" });
    }

    if (project.managerId.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ msg: "You can access Only your own project." });
    }

    // Title Validation
    if (!isValid(title)) {
      return res.status(400).json({ msg: "Task Title is Required" });
    }

    if (title.trim().length < 3 || title.trim().length > 100) {
      return res
        .status(400)
        .json({ msg: "Task Title must be between 3 to 100 Characters." });
    }

    // Description Validation
    if (description !== undefined) {
      if (description.trim().length < 25 || description.trim().length > 500) {
        return res
          .status(400)
          .json({ msg: "Description must be between 25 to 500 characters." });
      }
    }

    // Status Validation
    if (status !== undefined) {
      if (!taskStatus.includes(status)) {
        return res.status(400).json({ msg: "Invalid Status" });
      }
    }

    // Priority Validation
    if (priority !== undefined) {
      if (!taskPriority.includes(priority)) {
        return res.status(400).json({ msg: "Invalid Priority" });
      }
    }

    // Due Date Validation
    if (dueDate !== undefined) {
      if (!isValidDate(dueDate)) {
        return res.status(400).json({ msg: "Invalid Due Date" });
      }
    }

    taskData.managerId = req.userId;

    let task = await TaskModel.create(taskData);
    return res.status(201).json({ msg: "Task Added Successfully", task });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get Project Tasks (Manager) - Search, Filter, Pagination
const getProjectTasks = async (req, res) => {
  try {
    let projectId = req.params.id;

    if (!isValidObjectId(projectId)) {
      return res.status(400).json({ msg: "Invalid Project Id" });
    }

    let project = await ProjectModel.findById(projectId);

    if (!project) {
      return res.status(404).json({ msg: "Project Not Found" });
    }

    if (project.managerId.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ msg: "You can access Only your own project." });
    }

    let { search, status, priority, page, limit } = req.query;

    let filter = { projectId };

    // Search By Task Title
    if (search !== undefined && isValid(search)) {
      filter.title = { $regex: search.trim(), $options: "i" };
    }

    // Filter By Status
    if (status !== undefined) {
      if (!taskStatus.includes(status)) {
        return res.status(400).json({ msg: "Invalid Status" });
      }

      filter.status = status;
    }

    // Filter By Priority
    if (priority !== undefined) {
      if (!taskPriority.includes(priority)) {
        return res.status(400).json({ msg: "Invalid Priority" });
      }
    }

    // Pagination
    page = page === undefined ? 1 : Number(page);
    limit = limit === undefined ? 10 : Number(limit);

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({ msg: "Invalid Page Number" });
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
      return res
        .status(400)
        .json({ msg: "Page Limit must be between 1 and 10" });
    }

    let totalTasks = await TaskModel.countDocuments(filter);
    let tasks = await TaskModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    if (tasks.length === 0) {
      return res.status(404).json({ msg: "No Tasks Found" });
    }

    return res.status(200).json({
      msg: "Tasks Fetched Successfully",
      totalTasks,
      totalPages: Math.ceil(totalTasks / limit),
      currentPage: page,
      tasks,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get Task By Id (Manager)
const getTaskById = async (req, res) => {
  try {
    let taskId = req.params.id;
    if (!isValidObjectId(taskId)) {
      return res.status(400).json({ msg: "Invalid Task Id" });
    }

    let task = await TaskModel.findById(taskId);
    if (!task) {
      return res.status(404).json({ msg: "Task Not Found" });
    }

    if (task.managerId.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ msg: "You can access Only your own Task." });
    }

    return res.status(200).json({ msg: "Task Fetched Successfully", task });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Update Task (Manager)
const updateTask = async (req, res) => {
  try {
    let taskId = req.params.id;
    if (!isValidObjectId(taskId)) {
      return res.status(400).json({ msg: "Invalid Task Id" });
    }

    let taskData = req.body;
    if (!taskData || Object.keys(taskData).length === 0) {
      return res.status(400).json({ msg: "Bad Request! Enter Data to Update" });
    }

    let task = await TaskModel.findById(taskId);
    if (!task) {
      return res.status(404).json({ msg: "Task Not Found" });
    }

    if (task.managerId.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ msg: "You can update Only your own Task." });
    }

    let { title, description, status, priority, dueDate } = taskData;

    let updatedData = {};

    if (title !== undefined) {
      if (!isValid(title)) {
        return res.status(400).json({ msg: "Task Title is Required" });
      }

      if (title.trim().length < 3 || title.trim().length > 100) {
        return res
          .status(400)
          .json({ msg: "Task Title must be between 3 to 100 Characters." });
      }

      updatedData.title = title;
    }

    if (description !== undefined) {
      if (description.trim().length < 25 || description.trim().length > 500) {
        return res
          .status(400)
          .json({ msg: "Description must be between 25 to 500 characters." });
      }

      updatedData.description = description;
    }

    if (status !== undefined) {
      if (!taskStatus.includes(status)) {
        return res.status(400).json({ msg: "Invalid Status" });
      }
      updatedData.status = status;
    }

    if (priority !== undefined) {
      if (!taskPriority.includes(priority)) {
        return res.status(400).json({ msg: "Invalid Priority" });
      }

      updatedData.priority = priority;
    }

    if (dueDate !== undefined) {
      if (!isValidDate(dueDate)) {
        return res.status(400).json({ msg: "Invalid Due Date" });
      }
      updatedData.dueDate = dueDate;
    }

    let updatedTask = await TaskModel.findByIdAndUpdate(taskId, updatedData, {
      new: true,
    });

    return res
      .status(200)
      .json({ msg: "Task Updated Successfully", updatedTask });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Delete Task (Manager)
const deleteTask = async (req, res) => {
  try {
    let taskId = req.params.id;
    if (!isValidObjectId(taskId)) {
      return res.status(400).json({ msg: "Invalid Task Id" });
    }

    let task = await TaskModel.findById(taskId);
    if (!task) {
      return res.status(404).json({ msg: "Task Not Found" });
    }

    if (task.managerId.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ msg: "You can delete Only your own Task." });
    }

    await TaskModel.findByIdAndDelete(taskId);
    return res.status(200).json({ msg: "Task Deleted Successfully" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

module.exports = {
  addTask,
  getProjectTasks,
  getTaskById,
  updateTask,
  deleteTask,
};
