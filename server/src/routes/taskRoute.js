const router = require("express").Router();

const {
  addTask,
  getProjectTasks,
  getTaskById,
  updateTask,
  deleteTask,
} = require("../controllers/taskController");

const { authentication, authManager } = require("../middlewares/auth");

router.post("/add-task", authentication, authManager, addTask);
router.get("/project-tasks/:id", authentication, authManager, getProjectTasks);
router.get("/get-task/:id", authentication, authManager, getTaskById);
router.put("/update/:id", authentication, authManager, updateTask);
router.delete("/delete/:id", authentication, authManager, deleteTask);

module.exports = router;
