const router = require("express").Router();

const {
  generateTaskChecklist,
  saveAITasks,
  generateProjectSummary,
  getBudgetInsights,
} = require("../controllers/aiController");

const { authentication, authManager } = require("../middlewares/auth");

router.post(
  "/generate-checklist",
  authentication,
  authManager,
  generateTaskChecklist,
);
router.post("/save-tasks", authentication, authManager, saveAITasks);
router.post(
  "/generate-summary/:id",
  authentication,
  authManager,
  generateProjectSummary,
);
router.post(
  "/budget-insights/:id",
  authentication,
  authManager,
  getBudgetInsights,
);

module.exports = router