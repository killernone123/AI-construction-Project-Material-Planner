const mongoose = require("mongoose");
const ProjectModel = require("../models/projectModel");
const TaskModel = require("../models/taskModel");
const MaterialModel = require("../models/materialModel");
const ExpenseModel = require("../models/expenseModel");

// Manager Dashboard
const getManagerDashboard = async (req, res) => {
  try {
    let managerId = new mongoose.Types.ObjectId(req.userId);

    // Projects
    let totalProjects = await ProjectModel.countDocuments({ managerId });

    let projectStatusData = await ProjectModel.aggregate([
      { $match: { managerId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    let projectsByStatus = {
      planning: 0,
      "in-progress": 0,
      "on-hold": 0,
      completed: 0,
    };

    projectStatusData.forEach((item) => {
      projectsByStatus[item._id] = item.count;
    });

    // Tasks
    let totalTasks = await TaskModel.countDocuments({ managerId });

    let tasksStatusData = await TaskModel.aggregate([
      { $match: { managerId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    let tasksByStatus = {
      todo: 0,
      "in-progress": 0,
      completed: 0,
    };

    tasksStatusData.forEach((item) => {
      tasksByStatus[item._id] = item.count;
    });

    let pendingHighPriorityTasks = await TaskModel.countDocuments({
      managerId,
      priority: "high",
      status: { $ne: "completed" },
    });

    // Materials
    let totalMaterials = await MaterialModel.countDocuments({ managerId });

    let lowStockCount = await MaterialModel.countDocuments({
      managerId,
      $expr: { $lte: ["$quantity", "$minStockLevel"] },
    });

    // Budget
    let budgetData = await ProjectModel.aggregate([
      { $match: { managerId } },
      { $group: { _id: null, total: { $sum: "$budget" } } },
    ]);

    let expenseData = await ExpenseModel.aggregate([
      { $match: { managerId } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    let totalBudget = budgetData.length > 0 ? budgetData[0].total : 0;
    let totalSpent = expenseData.length > 0 ? expenseData[0].total : 0;

    let remainingBudget = totalBudget - totalSpent;

    let utilizationPercent =
      totalBudget === 0
        ? 0
        : Math.round((totalSpent / totalBudget) * 10000) / 100;

    // Recent Data
    let recentProjects = await ProjectModel.find({ managerId })
      .sort({
        createdAt: -1,
      })
      .limit(5);

    let recentExpenses = await ExpenseModel.find({ managerId })
      .populate("projectId", "projectName")
      .sort({ createdAt: -1 })
      .limit(5);

    return res.status(200).json({
      msg: "Dashboard fetched Successfully",
      dashboard: {
        totalProjects,
        projectsByStatus,
        totalTasks,
        tasksByStatus,
        pendingHighPriorityTasks,
        totalMaterials,
        lowStockCount,
        budget: {
          totalBudget,
          totalSpent,
          remainingBudget,
          utilizationPercent,
        },
        recentProjects,
        recentExpenses,
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

module.exports = { getManagerDashboard };
