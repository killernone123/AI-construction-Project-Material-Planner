const router = require("express").Router();

const {
  addMaterial,
  getProjectMaterials,
  getLowStockMaterials,
  getMaterialById,
  updateMaterial,
  updateMaterialStock,
  deleteMaterial,
} = require("../controllers/materialController");

const { authentication, authManager } = require("../middlewares/auth");

router.post("/add-material", authentication, authManager, addMaterial);
router.get("/low-stock", authentication, authManager, getLowStockMaterials);
router.get(
  "/project-materials/:id",
  authentication,
  authManager,
  getProjectMaterials,
);
router.get("/get-material/:id", authentication, authManager, getMaterialById);
router.put("/update/:id", authentication, authManager, updateMaterial);
router.put(
  "/update-stock/:id",
  authentication,
  authManager,
  updateMaterialStock,
);
router.delete("/delete/:id", authentication, authManager, deleteMaterial);

module.exports = router;
