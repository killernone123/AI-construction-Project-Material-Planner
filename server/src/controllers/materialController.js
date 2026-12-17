const MaterialModel = require("../models/materialModel");
const ProjectModel = require("../models/projectModel");

const { isValid, isValidObjectId } = require("../utils/validator");

const materialUnits = [
  "kg",
  "ton",
  "bag",
  "piece",
  "litre",
  "meter",
  "sq-ft",
  "cubic-meter",
];

// Add Materials (Manager)
const addMaterial = async (req, res) => {
  try {
    let materialData = req.body;

    if (!materialData || Object.keys(materialData).length === 0) {
      return res.status(400).json({ msg: "Bad Request! No Data Provided" });
    }

    let {
      projectId,
      materialName,
      unit,
      quantity,
      minStockLevel,
      costPerUnit,
    } = materialData;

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

    // Material Name Validation
    if (!isValid(materialName)) {
      return res.status(400).json({ msg: "Material Name is Required" });
    }

    if (materialName.trim().length < 2 || materialName.trim().length > 100) {
      return res
        .status(400)
        .json({ msg: "Material Name must be between 2 to 100 Characters." });
    }

    let duplicateMaterial = await MaterialModel.findOne({
      projectId,
      materialName: { $regex: `^${materialName.trim()}$`, $options: "i" },
    });

    if (duplicateMaterial) {
      return res.status(400).json({ msg: "Material Already Exists" });
    }

    // Unit Validation
    if (!isValid(unit)) {
      return res.status(400).json({ msg: "Unit is Required" });
    }

    if (!materialUnits.includes(unit)) {
      return res.status(400).json({ msg: "Invalid Unit" });
    }

    // Quantity Validation
    if (!isValid(quantity)) {
      return res.status(400).json({ msg: "Quantity is Required" });
    }

    if (isNaN(Number(quantity)) || Number(quantity) < 0) {
      return res.status(400).json({ msg: "Quantity Cannot be negative" });
    }

    // Min Stock Level Validation
    if (minStockLevel !== undefined) {
      if (!isValid(minStockLevel)) {
        return res.status(400).json({ msg: "Min Stock Level is Required" });
      }

      if (isNaN(Number(minStockLevel)) || Number(minStockLevel) < 0) {
        return res
          .status(400)
          .json({ msg: "Min Stock Level Cannot be negative" });
      }
    }

    // Cost Per Unit Validation
    if (!isValid(costPerUnit)) {
      return res.status(400).json({ msg: "Cost Per Unit is Required" });
    }

    if (isNaN(Number(costPerUnit)) || Number(costPerUnit) < 0) {
      return res.status(400).json({ msg: "Cost Per Unit Cannot be negative" });
    }

    let material = await MaterialModel.create({
      projectId,
      managerId: req.userId,
      materialName,
      unit,
      quantity: Number(quantity),
      minStockLevel: minStockLevel === undefined ? 0 : Number(minStockLevel),
      costPerUnit: Number(costPerUnit),
    });

    return res
      .status(201)
      .json({ msg: "Material Added Successfully", material });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get Project Materials (Manager) - Search, Pagination
const getProjectMaterials = async (req, res) => {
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

    let { search, page, limit } = req.query;

    let filter = { projectId };

    // Search By Material Name
    if (search !== undefined && isValid(search)) {
      filter.materialName = { $regex: search.trim(), $options: "i" };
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

    let totalMaterials = await MaterialModel.countDocuments(filter);

    let materials = await MaterialModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    if (materials.length === 0) {
      return res.status(404).json({ msg: "No Materials Found" });
    }

    return res.status(200).json({
      msg: "Materials Fetched Successfully",
      totalMaterials,
      totalPages: Math.ceil(totalMaterials / limit),
      currentPage: page,
      materials,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get Low Stock Materials (Manager)
const getLowStockMaterials = async (req, res) => {
  try {
    let { projectId } = req.query;

    let filter = {
      managerId: req.userId,
      $expr: { $lte: ["$quantity", "$minStockLevel"] },
    };

    if (projectId !== undefined) {
      if (!isValidObjectId(projectId)) {
        return res.status(400).json({ msg: "Invalid Project Id" });
      }

      filter.projectId = projectId;
    }

    let materials = await MaterialModel.find(filter)
      .populate("projectId", "projectName")
      .sort({ quantity: 1 });

    if (materials.length === 0) {
      return res.status(404).json({ msg: "No Low Stock Materials" });
    }

    return res.status(200).json({
      msg: "Low Stock Materials Fetched Successfully",
      totalLowStock: materials.length,
      materials,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get Material By Id (Manager)
const getMaterialById = async (req, res) => {
  try {
    let materialId = req.params.id;
    if (!isValidObjectId(materialId)) {
      return res.status(400).json({ msg: "Invalid Material Id" });
    }

    let material = await MaterialModel.findById(materialId);
    if (!material) {
      return res.status(404).json({ msg: "Material Not Found" });
    }

    if (material.managerId.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ msg: "You can access Only Your Own Material" });
    }

    return res
      .status(200)
      .json({ msg: "Material Fetched Successfully", material });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Update Material Details (Manager)
const updateMaterial = async (req, res) => {
  try {
    let materialId = req.params.id;
    if (!isValidObjectId(materialId)) {
      return res.status(400).json({ msg: "Invalid Material Id" });
    }

    let materialData = req.body;
    if (!materialData || Object.keys(materialData).length === 0) {
      return res.status(400).json({ msg: "Bad Request! Enter Data to Update" });
    }

    let material = await MaterialModel.findById(materialId);
    if (!material) {
      return res.status(404).json({ msg: "Material Not Found" });
    }

    if (material.managerId.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ msg: "You can update Only Your Own Material" });
    }

    let { materialName, unit, minStockLevel, costPerUnit } = materialData;

    let updatedData = {};

    if (materialName !== undefined) {
      if (!isValid(materialName)) {
        return res.status(400).json({ msg: "Material Name is Required" });
      }

      if (materialName.trim().length < 2 || materialName.trim().length > 100) {
        return res
          .status(400)
          .json({ msg: "Material Name must be between 2 to 100 Characters." });
      }

      let duplicateMaterial = await MaterialModel.findOne({
        projectId: material.projectId,
        materialName: { $regex: `^${materialName.trim()}$`, $options: "i" },
        _id: { $ne: materialId },
      });

      if (duplicateMaterial) {
        return res.status(400).json({ msg: "Material Already Exists" });
      }

      updatedData.materialName = materialName;
    }

    if (unit !== undefined) {
      if (!isValid(unit)) {
        return res.status(400).json({ msg: "Unit is Required" });
      }

      if (!materialUnits.includes(unit)) {
        return res.status(400).json({ msg: "Invalid Unit" });
      }
      updatedData.unit = unit;
    }

    if (minStockLevel !== undefined) {
      if (!isValid(minStockLevel)) {
        return res.status(400).json({ msg: "Min Stock Level is Required" });
      }

      if (isNaN(Number(minStockLevel)) || Number(minStockLevel) < 0) {
        return res
          .status(400)
          .json({ msg: "Min Stock Level Cannot be negative" });
      }
      updatedData.minStockLevel = Number(minStockLevel);
    }

    if (costPerUnit !== undefined) {
      if (!isValid(costPerUnit)) {
        return res.status(400).json({ msg: "Cost Per Unit is Required" });
      }

      if (isNaN(Number(costPerUnit)) || Number(costPerUnit) < 0) {
        return res
          .status(400)
          .json({ msg: "Cost Per Unit Cannot be negative" });
      }

      updatedData.costPerUnit = Number(costPerUnit);
    }

    let updatedMaterial = await MaterialModel.findByIdAndUpdate(
      materialId,
      updatedData,
      { new: true },
    );

    return res
      .status(200)
      .json({ msg: "Material Updated Successfully", updatedMaterial });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Update Material Stock (Manager)
const updateMaterialStock = async (req, res) => {
  try {
    let materialId = req.params.id;
    if (!isValidObjectId(materialId)) {
      return res.status(400).json({ msg: "Invalid Material Id" });
    }

    let stockData = req.body;
    if (!stockData || Object.keys(stockData).length === 0) {
      return res.status(400).json({ msg: "Bad Request! Enter Data to Update" });
    }

    let { action, quantity } = stockData;

    if (!isValid(action)) {
      return res.status(400).json({ msg: "Action is Required" });
    }

    if (action !== "add" && action !== "use") {
      return res.status(400).json({ msg: "Action must be add or use." });
    }

    if (!isValid(quantity)) {
      return res.status(400).json({ msg: "Quantity is Required" });
    }

    if (isNaN(Number(quantity)) || Number(quantity) <= 0) {
      return res.status(400).json({ msg: "Quantity Must be Greater than 0." });
    }

    quantity = Number(quantity);

    let material = await MaterialModel.findById(materialId);
    if (!material) {
      return res.status(404).json({ msg: "Material Not Found" });
    }

    if (material.managerId.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ msg: "You can access Only Your Own Material" });
    }

    let updatedMaterial;

    if (action === "add") {
      updatedMaterial = await MaterialModel.findByIdAndUpdate(
        materialId,
        { $inc: { quantity: quantity } },
        { new: true },
      );
    } else {
      updatedMaterial = await MaterialModel.findOneAndUpdate(
        {
          _id: materialId,
          quantity: { $gte: quantity },
        },
        { $inc: { quantity: -quantity } },
        { new: true },
      );
    }

    if (!updateMaterial) {
      return res.status(400).json({ msg: "Not Enough Stock Available" });
    }

    let isLowStock = updatedMaterial.quantity <= updatedMaterial.minStockLevel;

    return res.status(200).json({
      msg: "Material Stock Updated Successfully",
      isLowStock,
      updatedMaterial,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Delete Material (Manager)
const deleteMaterial = async (req, res) => {
  try {
    let materialId = req.params.id;
    if (!isValidObjectId(materialId)) {
      return res.status(400).json({ msg: "Invalid Material Id" });
    }

    let material = await MaterialModel.findById(materialId);
    if (!material) {
      return res.status(404).json({ msg: "Material Not Found" });
    }

    if (material.managerId.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ msg: "You can access Only Your Own Material" });
    }

    await MaterialModel.findByIdAndDelete(materialId);
    return res.status(200).json({ msg: "Material Deleted Successfully" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

module.exports = {
  addMaterial,
  getProjectMaterials,
  getLowStockMaterials,
  getMaterialById,
  updateMaterial,
  updateMaterialStock,
  deleteMaterial,
};
