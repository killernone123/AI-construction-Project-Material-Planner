const router = require("express").Router();

const {
  addExpense,
  getProjectExpenses,
  getBudgetSummary,
  getExpenseById,
  updateExpense,
  deleteExpense,
} = require("../controllers/expenseController");

const { authentication, authManager } = require("../middlewares/auth");

router.post("/add-expense", authentication, authManager, addExpense);

router.get(
  "/project-expenses/:id",
  authentication,
  authManager,
  getProjectExpenses,
);

router.get(
  "/budget-summary/:id",
  authentication,
  authManager,
  getBudgetSummary,
);

router.get("/get-expense/:id", authentication, authManager, getExpenseById);

router.put("/update/:id", authentication, authManager, updateExpense);

router.delete("/delete/:id", authentication, authManager, deleteExpense);

module.exports = router;
