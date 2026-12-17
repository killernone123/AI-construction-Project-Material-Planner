const ProjectModel = require("../models/projectModel");
const TaskModel = require("../models/taskModel");
const MaterialModel = require("../models/materialModel");
const ExpenseModel = require("../models/expenseModel");

const { isValid, isValidObjectId, isValidDate } = require("../utils/validator");

const projectStatus = ["planning", "in-progress", "on-hold", "completed"];

// Add Project (Manager)
const addProject = async (req, res) => {
  try {
    let projectData = req.body;

    if (!projectData || Object.keys(projectData).length === 0) {
      return res.status(400).json({ msg: "Bad Request! No Data Provided" });
    }

    let {
      projectName,
      description,
      location,
      budget,
      startDate,
      endDate,
      status,
    } = projectData;

    // Project Name Validation
    if (!isValid(projectName)) {
      return res.status(400).json({ msg: "Project Name is Required" });
    }

    if (projectName.trim().length < 3 || projectName.trim().length > 100) {
      return res
        .status(400)
        .json({ msg: "Project Name must be between 3 to 100 Characters." });
    }

    let duplicateProject = await ProjectModel.findOne({
      managerId: req.userId,
      projectName: {
        $regex: `^${projectName.trim()}$`,
        $options: "i",
      },
    });

    if (duplicateProject) {
      return res.status(400).json({ msg: "Project Name Already Exists" });
    }

    // Description Validation
    if (!isValid(description)) {
      return res.status(400).json({ msg: "Project Description is Required" });
    }

    if (description.trim().length < 25 || description.trim().length > 500) {
      return res.status(400).json({
        msg: "Project Description must be between 25 to 500 Characters.",
      });
    }

    // Location Validation
    if (!isValid(location)) {
      return res.status(400).json({ msg: "Project Location is Required" });
    }

    // Budget Validation
    if (!isValid(budget)) {
      return res.status(400).json({ msg: "Project Budget is Required" });
    }

    if (isNaN(Number(budget)) || Number(budget) <= 0) {
      return res.status(400).json({ msg: "Budget Must be Greater than 0" });
    }

    // Start Date Validation
    if (!isValid(startDate)) {
      return res.status(400).json({ msg: "Start Date is Required" });
    }

    if (!isValidDate(startDate)) {
      return res.status(400).json({ msg: "Invalid Start Date" });
    }

    // End Date Validation
    if (!isValid(endDate)) {
      return res.status(400).json({ msg: "End Date is Required" });
    }

    if (!isValidDate(endDate)) {
      return res.status(400).json({ msg: "Invalid End Date" });
    }

    if (new Date(endDate) < new Date(startDate)) {
      return res
        .status(400)
        .json({ msg: "End Date Cannot be Before Start Date" });
    }

    // Status Validation
    if (status !== undefined) {
      if (!projectStatus.includes(status)) {
        return res.status(400).json({ msg: "Invalid Status" });
      }
    }

    projectData.managerId = req.userId;

    let project = await ProjectModel.create(projectData);
    return res.status(201).json({ msg: "Project Added Successfully", project });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get My Projects (Manager) - Search, Filter, Pagination
const getMyProjects = async (req, res) => {
  try {
    let { search, status, page, limit } = req.query;

    let filter = { managerId: req.userId };

    // Search By Project Name
    if (search !== undefined && isValid(search)) {
      filter.projectName = { $regex: search.trim(), $options: "i" };
    }

    // Filter By Status
    if (status !== undefined) {
      if (!projectStatus.includes(status)) {
        return res.status(400).json({ msg: "Invalid Status" });
      }
      filter.status = status;
    }

    page = page === undefined ? 1 : Number(page);
    limit = limit === undefined ? 5 : Number(limit);

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({ msg: "Invalid Page Number" });
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
      return res
        .status(400)
        .json({ msg: "Page Limit must be between 1 and 10" });
    }

    let totalProjects = await ProjectModel.countDocuments(filter);

    let projects = await ProjectModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    if (projects.length === 0) {
      return res.status(404).json({ msg: "No Projects Found" });
    }

    return res.status(200).json({
      msg: "Projects Fetched Successfully",
      totalProjects,
      totalPages: Math.ceil(totalProjects / limit),
      currentPage: page,
      projects,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get Project By Id (Manager)
const getProjectById = async (req, res) => {
  try {
    let projectId = req.params.id;
    if (!isValidObjectId(projectId)) {
      return res.status(400).json({ msg: "Invalid Project Id" });
    }

    let project = await ProjectModel.findById(projectId);
    if (!project) {
      return res.status(404).json({ msg: "Project Not Found" });
    }

    if (project.managerId.toString() !== req.userId) {
      return res
        .status(403)
        .json({ msg: "You can access Only your own project" });
    }

    return res
      .status(200)
      .json({ msg: "Project Fetched Successfully", project });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Update Project (Manager)
const updateProject = async (req, res) => {
  try {
    let projectId = req.params.id;

    if (!isValidObjectId(projectId)) {
      return res.status(400).json({ msg: "Invalid Project Id" });
    }

    let projectData = req.body;

    if (!projectData || Object.keys(projectData).length === 0) {
      return res.status(400).json({ msg: "Bad Request! Enter Data to Update" });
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

    let {
      projectName,
      description,
      location,
      budget,
      startDate,
      endDate,
      status,
    } = projectData;

    let updatedData = {};

    if (projectName !== undefined) {
      if (!isValid(projectName)) {
        return res.status(400).json({ msg: "Project Name is Required" });
      }

      if (projectName.trim().length < 3 || projectName.trim().length > 100) {
        return res
          .status(400)
          .json({ msg: "Project Name must be between 3 to 100 Characters." });
      }

      let duplicateProject = await ProjectModel.findOne({
        managerId: req.userId,
        projectName: {
          $regex: `^${projectName.trim()}$`,
          $options: "i",
        },
        _id: { $ne: projectId },
      });

      if (duplicateProject) {
        return res.status(400).json({ msg: "Project Name Already Exists" });
      }

      updatedData.projectName = projectName.trim();
    }

    if (description !== undefined) {
      if (!isValid(description)) {
        return res.status(400).json({ msg: "Project Description is Required" });
      }

      if (description.trim().length < 25 || description.trim().length > 500) {
        return res.status(400).json({
          msg: "Project Description must be between 25 to 500 Characters.",
        });
      }

      updatedData.description = description.trim();
    }

    if (location !== undefined) {
      if (!isValid(location)) {
        return res.status(400).json({ msg: "Project Location is Required" });
      }

      updatedData.location = location.trim();
    }

    if (budget !== undefined) {
      if (!isValid(budget)) {
        return res.status(400).json({ msg: "Project Budget is Required" });
      }

      if (isNaN(Number(budget)) || Number(budget) <= 0) {
        return res.status(400).json({ msg: "Budget Must be Greater than 0" });
      }

      let spent = await ExpenseModel.aggregate([
        { $match: { projectId: project._id } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]);

      let totalSpent = spent.length > 0 ? spent[0].total : 0;

      if (Number(budget) < totalSpent) {
        return res
          .status(400)
          .json({ msg: "Budget Cannot be less than Total Expenses" });
      }

      updatedData.budget = Number(budget);
    }

    if (startDate !== undefined) {
      if (!isValid(startDate)) {
        return res.status(400).json({ msg: "Start Date is Required" });
      }

      if (!isValidDate(startDate)) {
        return res.status(400).json({ msg: "Invalid Start Date" });
      }

      updatedData.startDate = startDate;
    }

    if (endDate !== undefined) {
      if (!isValid(endDate)) {
        return res.status(400).json({ msg: "End Date is Required" });
      }

      if (!isValidDate(endDate)) {
        return res.status(400).json({ msg: "Invalid End Date" });
      }

      updatedData.endDate = endDate;
    }

    let finalStartDate = updatedData.startDate || project.startDate;
    let finalEndDate = updatedData.endDate || project.endDate;

    if (new Date(finalEndDate) < new Date(finalStartDate)) {
      return res
        .status(400)
        .json({ msg: "End Date Cannot be Before Start Date" });
    }

    if (status !== undefined) {
      if (!projectStatus.includes(status)) {
        return res.status(400).json({ msg: "Invalid Status" });
      }

      updatedData.status = status;
    }

    let updatedProject = await ProjectModel.findByIdAndUpdate(
      projectId,
      updatedData,
      { new: true },
    );

    return res
      .status(200)
      .json({ msg: "Project Updated Successfully", updatedProject });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Delete Project (Manager)
const deleteProject = async (req, res) => {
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

    await TaskModel.deleteMany({ projectId });
    await MaterialModel.deleteMany({ projectId });
    await ExpenseModel.deleteMany({ projectId });

    await ProjectModel.findByIdAndDelete(projectId);

    return res.status(200).json({ msg: "Project Deleted Successfully" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

module.exports = {
  addProject,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject,
};
