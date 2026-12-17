const ExpenseModel = require("../models/expenseModel");
const ProjectModel = require("../models/projectModel");

const { isValid, isValidObjectId, isValidDate } = require("../utils/validator");

const expenseCategories = [
  "material",
  "labour",
  "equipment",
  "transport",
  "permit",
  "other",
];

// Add Expense
const addExpense = async (req, res) => {
  try {
    let expenseData = req.body;

    if (!expenseData || Object.keys(expenseData).length === 0) {
      return res.status(400).json({ msg: "Bad Request! No Data Provided" });
    }

    let { projectId, title, category, amount, expenseDate, note } = expenseData;

    // ProjectId Validation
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
      return res.status(400).json({ msg: "Expense Title is Required" });
    }

    if (title.trim().length < 3 || title.trim().length > 100) {
      return res
        .status(400)
        .json({ msg: "Expense Title must be between 3 to 100 Characters" });
    }

    // Category Validation
    if (!isValid(category)) {
      return res.status(400).json({ msg: "Category is Required" });
    }

    if (!expenseCategories.includes(category)) {
      return res.status(400).json({ msg: "Invalid Category" });
    }

    // Amount Validation
    if (!isValid(amount)) {
      return res.status(400).json({ msg: "Amount is Required" });
    }

    if (isNaN(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({ msg: "Amount must be greater than 0" });
    }

    // Expense Date Validation
    if (expenseDate !== undefined) {
      if (!isValidDate(expenseDate)) {
        return res.status(400).json({ msg: "Invalid Expense date" });
      }
    }

    // Note Validation
    if (note !== undefined) {
      if (note.trim().length < 10 || note.trim().length > 300) {
        return res
          .status(400)
          .json({ msg: "Note Must be between 10 to 300 Characters" });
      }
    }

    let expense = await ExpenseModel.create({
      projectId,
      managerId: req.userId,
      title,
      category,
      amount: Number(amount),
      expenseDate,
      note,
    });

    let spent = await ExpenseModel.aggregate([
      { $match: { projectId: project._id } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    let totalSpent = spent.length > 0 ? spent[0].total : 0;
    let remainingBudget = project.budget - totalSpent;

    return res.status(201).json({
      msg: "Expense Added Successfully",
      isOverBudget: remainingBudget < 0,
      totalSpent,
      remainingBudget,
      expense,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get Project Expenses - Search, Filter, Pagination
const getProjectExpenses = async (req, res) => {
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

    let { search, category, page, limit } = req.query;

    let filter = { projectId };

    // Search By Expense Title
    if (search !== undefined && isValid(search)) {
      filter.title = { $regex: search.trim(), $options: "i" };
    }

    // Filter By Category
    if (category !== undefined) {
      if (!expenseCategories.includes(category)) {
        return res.status(400).json({ msg: "Invalid Category" });
      }

      filter.category = category;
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

    let totalExpenses = await ExpenseModel.countDocuments(filter);

    let expenses = await ExpenseModel.find(filter)
      .sort({ expenseDate: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    if (expenses.length === 0) {
      return res.status(404).json({ msg: "No Expenses Found" });
    }

    return res.status(200).json({
      msg: "Expenses Fetched Successfully",
      totalExpenses,
      totalPages: Math.ceil(totalExpenses / limit),
      currentPage: page,
      expenses,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get Budget Summary
const getBudgetSummary = async (req, res) => {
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

    // Category Wise Total
    let categoryWise = await ExpenseModel.aggregate([
      { $match: { projectId: project._id } },
      { $group: { _id: "$category", total: { $sum: "$amount" } } },
      { $sort: { total: -1 } },
    ]);

    let totalSpent = categoryWise.reduce((sum, item) => sum + item.total, 0);
    let remainingBudget = project.budget - totalSpent;
    let utilizationPercent =
      Math.round((totalSpent / project.budget) * 10000) / 100;

    let budgetStatus = "safe";
    if (utilizationPercent > 100) {
      budgetStatus = "over-budget";
    } else if (utilizationPercent >= 80) {
      budgetStatus = "warning";
    }

    return res.status(200).json({
      msg: "Budget Summary Fetched Successfully",
      budgetSumaary: {
        projectName: project.projectName,
        totalBudget: project.budget,
        totalSpent,
        remainingBudget,
        utilizationPercent,
        budgetStatus,
        categoryWise: categoryWise.map((i) => ({
          category: i._id,
          total: i.total,
        })),
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get Expense By Id
const getExpenseById = async (req, res) => {
  try {
    let expenseId = req.params.id;
    if (!isValidObjectId(expenseId)) {
      return res.status(400).json({ msg: "Invalid Expense Id" });
    }

    let expense = await ExpenseModel.findById(expenseId);

    if (!expense) {
      return res.status(404).json({ msg: "Expense Not Found" });
    }

    if (expense.managerId.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ msg: "You can access Only your own expense." });
    }

    return res
      .status(200)
      .json({ msg: "Expense Fetched Successfully", expense });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Update Expense
const updateExpense = async (req, res) => {
  try {
    let expenseId = req.params.id;
    if (!isValidObjectId(expenseId)) {
      return res.status(400).json({ msg: "Invalid Expense Id" });
    }

    let expenseData = req.body;

    if (!expenseData || Object.keys(expenseData).length === 0) {
      return res.status(400).json({ msg: "Bad Request! Enter Data to Update" });
    }

    let expense = await ExpenseModel.findById(expenseId);

    if (!expense) {
      return res.status(404).json({ msg: "Expense Not Found" });
    }

    if (expense.managerId.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ msg: "You can access Only your own expense." });
    }

    let { title, category, amount, expenseDate, note } = expenseData;

    let updatedData = {};

    if (title !== undefined) {
      if (!isValid(title)) {
        return res.status(400).json({ msg: "Expense Title is Required" });
      }

      if (title.trim().length < 3 || title.trim().length > 100) {
        return res
          .status(400)
          .json({ msg: "Expense Title must be between 3 to 100 Characters" });
      }
      updatedData.title = title;
    }

    if (category !== undefined) {
      if (!isValid(category)) {
        return res.status(400).json({ msg: "Category is Required" });
      }

      if (!expenseCategories.includes(category)) {
        return res.status(400).json({ msg: "Invalid Category" });
      }
      updatedData.category = category;
    }

    if (amount !== undefined) {
      if (!isValid(amount)) {
        return res.status(400).json({ msg: "Amount is Required" });
      }

      if (isNaN(Number(amount)) || Number(amount) <= 0) {
        return res.status(400).json({ msg: "Amount must be greater than 0" });
      }
      updatedData.amount = Number(amount);
    }

    if (expenseDate !== undefined) {
      if (!isValidDate(expenseDate)) {
        return res.status(400).json({ msg: "Invalid Expense date" });
      }
      updatedData.expenseDate = expenseDate;
    }

    if (note !== undefined) {
      if (note.trim().length < 10 || note.trim().length > 300) {
        return res
          .status(400)
          .json({ msg: "Note Must be between 10 to 300 Characters" });
      }
      updatedData.note = note;
    }

    let updatedExpense = await ExpenseModel.findByIdAndUpdate(
      expenseId,
      updatedData,
      { new: true },
    );

    return res
      .status(200)
      .json({ msg: "Expense Updated Successfully", updatedExpense });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Delete Expense
const deleteExpense = async (req, res) => {
  try {
    let expenseId = req.params.id;
    if (!isValidObjectId(expenseId)) {
      return res.status(400).json({ msg: "Invalid Expense Id" });
    }

    let expense = await ExpenseModel.findById(expenseId);

    if (!expense) {
      return res.status(404).json({ msg: "Expense Not Found" });
    }

    if (expense.managerId.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ msg: "You can access Only your own expense." });
    }

    await ExpenseModel.findByIdAndDelete(expenseId);

    return res.status(200).json({ msg: "Expense Deleted Successfully" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

module.exports = {
  addExpense,
  getProjectExpenses,
  getBudgetSummary,
  getExpenseById,
  updateExpense,
  deleteExpense,
};
