const jwt = require("jsonwebtoken");
const UserModel = require("../models/userModel");

// Authentication
const authentication = async (req, res, next) => {
  try {
    let authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ msg: "Login Token is Required" });
    }

    let token = authHeader;

    if (authHeader.startsWith("Bearer")) {
      token = authHeader.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ msg: "Login Token is Required" });
    }

    let decodedToken = jwt.verify(token, process.env.JWT_SECRET_KEY);

    let user = await UserModel.findById(decodedToken.userId);
    if (!user) {
      return res.status(401).json({ msg: "User Not Found" });
    }

    if (user.isBlocked) {
      return res
        .status(403)
        .json({ msg: "Your Account is Blocked. Contact Admin" });
    }

    req.userId = decodedToken.userId;
    req.role = decodedToken.role;

    next();
  } catch (error) {
    console.log(error);
    return res.status(401).json({ msg: "Invalid Or Expired Token" });
  }
};

// Authorization (Admin)
const authorization = async (req, res, next) => {
  try {
    if (req.role !== "admin") {
      return res.status(403).json({ msg: "Access Denied" });
    }
    next();
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Authorization (Owner)
const authManager = async (req, res, next) => {
  try {
    if (req.role !== "manager") {
      return res.status(403).json({ msg: "Access Denied" });
    }
    next();
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

module.exports = { authentication, authorization, authManager };
