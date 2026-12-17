const router = require("express").Router();

const {
  addProject,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject,
} = require("../controllers/projectController");

const { authentication, authManager } = require("../middlewares/auth");

// Manager Routes
router.post("/add-project", authentication, authManager, addProject);
router.get("/my-projects", authentication, authManager, getMyProjects);
router.get("/get-project/:id", authentication, authManager, getProjectById);
router.put("/update/:id", authentication, authManager, updateProject);
router.delete("/delete/:id", authentication, authManager, deleteProject);

module.exports = router;
