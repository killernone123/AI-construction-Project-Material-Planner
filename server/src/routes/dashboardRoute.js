const router = require("express").Router();

const { getManagerDashboard } = require("../controllers/dashboardController");

const { authentication, authManager } = require("../middlewares/auth");

router.get(
  "/manager-dashboard",
  authentication,
  authManager,
  getManagerDashboard,
);

module.exports = router;
