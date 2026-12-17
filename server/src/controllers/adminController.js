const UserModel = require("../models/userModel");
const ProjectModel = require("../models/projectModel");
const TaskModel = require("../models/taskModel");
const MaterialModel = require("../models/materialModel");
const ExpenseModel = require("../models/expenseModel");

const { isValid, isValidObjectId } = require("../utils/validator");

// Get All Users (Admin) - Search, Filter and Pagination
const getAllUsers = async (req, res) => {
  try {
    let { search, blocked, page, limit } = req.query;

    let filter = { role: "manager" };

    // Search By Name or Email
    if (search !== undefined && isValid(search)) {
      filter.$or = [
        { fullName: { $regex: search.trim(), $options: "i" } },
        { email: { $regex: search.trim(), $options: "i" } },
      ];
    }

    // Filter By Blocked (true / false)
    if (blocked !== undefined) {
      if (blocked !== "true" && blocked !== "false") {
        return res.status(400).json({ msg: "Blocked Must be true or false" });
      }
      filter.isBlocked = blocked === "true";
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

    let totalUsers = await UserModel.countDocuments(filter);

    let users = await UserModel.find(filter)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    if (users.length === 0) {
      return res.status(404).json({ msg: "No Users Found" });
    }

    return res.status(200).json({
      msg: "Users Fetched Successfully",
      totalUsers,
      totalPages: Math.ceil(totalUsers / limit),
      currentPage: page,
      users,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get User By Id (Admin) - with activity counts
const getUserById = async (req, res) => {
  try {
    let userId = req.params.id;
    if (!isValidObjectId(userId)) {
      return res.status(400).json({ msg: "Invalid User Id" });
    }

    let user = await UserModel.findById(userId).select("-password");
    if (!user) {
      return res.status(404).json({ msg: "User Not Found" });
    }

    let totalProjects = await ProjectModel.countDocuments({
      managerId: userId,
    });

    let totalTasks = await TaskModel.countDocuments({
      managerId: userId,
    });

    let totalMaterials = await MaterialModel.countDocuments({
      managerId: userId,
    });

    let totalExpenses = await ExpenseModel.countDocuments({
      managerId: userId,
    });

    return res.status(200).json({
      msg: "User Fetched Successfully",
      user,
      activity: { totalProjects, totalTasks, totalMaterials, totalExpenses },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Block / Unblock User (Admin)
const blockUnblockUser = async (req, res) => {
  try {
    let userId = req.params.id;
    if (!isValidObjectId(userId)) {
      return res.status(400).json({ msg: "Invalid User Id" });
    }

    let user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ msg: "User Not Found" });
    }

    if (user.role === "admin") {
      return res.status(400).json({ msg: "Admin Cannot be blocked" });
    }

    let updatedUser = await UserModel.findByIdAndUpdate(
      userId,
      {
        isBlocked: !user.isBlocked,
      },
      { new: true },
    ).select("-password");

    return res.status(200).json({
      msg: updatedUser.isBlocked
        ? "User Blocked Successfully"
        : "User Unblocked Successfully",
      updatedUser,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Delete User (Admin)
const deleteUser = async (req, res) => {
  try {
    let userId = req.params.id;
    if (!isValidObjectId(userId)) {
      return res.status(400).json({ msg: "Invalid User Id" });
    }

    let user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ msg: "User Not Found" });
    }

    if (user.role === "admin") {
      return res.status(400).json({ msg: "Admin Cannot be deleted" });
    }

    await ExpenseModel.deleteMany({ managerId: userId });
    await MaterialModel.deleteMany({ managerId: userId });
    await TaskModel.deleteMany({ managerId: userId });
    await ProjectModel.deleteMany({ managerId: userId });
    await UserModel.findByIdAndDelete(userId);

    return res.status(200).json({ msg: "User Deleted Successfully" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Platform Statistics (Admin)
const getPlatformStats = async (req, res) => {
  try {
    // Users
    let totalManagers = await UserModel.countDocuments({ role: "manager" });
    let blockedManagers = await UserModel.countDocuments({
      role: "manager",
      isBlocked: true,
    });

    // Projects
    let totalProjects = await ProjectModel.countDocuments();

    let projectStatusData = await ProjectModel.aggregate([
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

    // Tasks, Materials
    let totalTasks = await TaskModel.countDocuments();
    let totalMaterials = await MaterialModel.countDocuments();

    let lowStockCount = await MaterialModel.countDocuments({
      $expr: { $lte: ["$quantity", "$minStockLevel"] },
    });

    // Budget
    let budgetData = await ProjectModel.aggregate([
      { $group: { _id: null, total: { $sum: "$budget" } } },
    ]);

    let expenseData = await ExpenseModel.aggregate([
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    let totalBudget = budgetData.length > 0 ? budgetData[0].total : 0;
    let totalSpent = expenseData.length > 0 ? expenseData[0].total : 0;

    // Recent Managers
    let recentManagers = await UserModel.find({ role: "manager" })
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(5);

    return res.status(200).json({
      msg: "Platform Stats Fetched Successfully",
      stats: {
        totalManagers,
        activeManagers: totalManagers - blockedManagers,
        blockedManagers,
        totalProjects,
        projectsByStatus,
        totalTasks,
        totalMaterials,
        lowStockCount,
        totalBudget,
        totalSpent,
        recentManagers,
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  blockUnblockUser,
  deleteUser,
  getPlatformStats,
};
