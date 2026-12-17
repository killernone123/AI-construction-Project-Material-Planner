const UserModel = require("../models/userModel");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const {
  isValid,
  isValidFullName,
  isValidEmail,
  isValidPhone,
  isValidPassword,
  isValidObjectId,
} = require("../utils/validator");

// Signup User
const signupUser = async (req, res) => {
  try {
    let userData = req.body;
    if (!userData || Object.keys(userData).length === 0) {
      return res.status(400).json({ msg: "Bad Request! No data provided" });
    }

    let { fullName, email, phone, password } = userData;

    // FullName Validation
    if (!isValid(fullName)) {
      return res.status(400).json({ msg: "FullName is Required" });
    }

    if (fullName.trim().length < 2 || !isValidFullName(fullName)) {
      return res.status(400).json({ msg: "Invalid Fullname" });
    }

    // Email Validation
    if (!isValid(email)) {
      return res.status(400).json({ msg: "Email is Required" });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ msg: "Invalid Email" });
    }

    let uniqueEmail = await UserModel.findOne({ email });
    if (uniqueEmail) {
      return res.status(400).json({ msg: "Email Already Exists" });
    }

    // Phone Number Validation
    if (!isValid(phone)) {
      return res.status(400).json({ msg: "Phone Number is Required" });
    }

    if (!isValidPhone(phone)) {
      return res.status(400).json({ msg: "Invalid Phone Number" });
    }

    let uniquePhone = await UserModel.findOne({ phone });
    if (uniquePhone) {
      return res.status(400).json({ msg: "Phone Number Already Exists" });
    }

    // Password Validation
    if (!isValid(password)) {
      return res.status(400).json({ msg: "Password is Required" });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({ msg: "Invalid Password" });
    }

    let hashedPassword = await bcrypt.hash(password, 10);

    let userAdded = await UserModel.create({
      fullName,
      email,
      phone,
      password: hashedPassword,
      role: "manager",
    });

    userAdded = userAdded.toObject();
    delete userAdded.password;
    return res.status(201).json({ msg: "Signup Successfull Done", userAdded });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Login Manager / Admin
const loginUser = async (req, res) => {
  try {
    let data = req.body;
    if (!data || Object.keys(data).length === 0) {
      return res.status(400).json({ msg: "Bad Request! No data provided" });
    }

    let { email, password } = data;

    if (!isValid(email)) {
      return res.status(400).json({ msg: "Email is Required" });
    }

    if (!isValid(password)) {
      return res.status(400).json({ msg: "Password is Required" });
    }

    let user = await UserModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ msg: "User Not Found" });
    }

    let passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(400).json({ msg: "Incorrect Password" });
    }

    if (user.isBlocked) {
      return res
        .status(403)
        .json({ msg: "Your Account is Blocked. Contact Admin" });
    }

    let token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "1d" },
    );

    user = user.toObject();
    delete user.password;

    return res.status(200).json({ msg: "Login Successfull", user, token });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Get Logged-In User Profile
const getProfile = async (req, res) => {
  try {
    let user = await UserModel.findById(req.userId).select("-password");
    if (!user) {
      return res.status(404).json({ msg: "User Not Found" });
    }

    return res.status(200).json({ msg: "Profile Fetched Successfully", user });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

// Update Logged-In User Profile
const updateProfile = async (req, res) => {
  try {
    let data = req.body;
    if (!data || Object.keys(data).length === 0) {
      return res.status(400).json({ msg: "Bad Request! Enter Data to Update" });
    }

    let { fullName, email, phone, password } = data;
    let updatedData = {};

    if (fullName !== undefined) {
      if (!isValid(fullName)) {
        return res.status(400).json({ msg: "FullName is Required" });
      }

      if (fullName.trim().length < 2 || !isValidFullName(fullName)) {
        return res.status(400).json({ msg: "Invalid Fullname" });
      }

      updatedData.fullName = fullName;
    }

    if (email !== undefined) {
      if (!isValid(email)) {
        return res.status(400).json({ msg: "Email is Required" });
      }

      if (!isValidEmail(email)) {
        return res.status(400).json({ msg: "Invalid Email" });
      }

      let uniqueEmail = await UserModel.findOne({
        email,
        _id: { $ne: req.userId },
      });
      if (uniqueEmail) {
        return res.status(400).json({ msg: "Email Already Exists" });
      }

      updatedData.email = email;
    }

    if (phone !== undefined) {
      if (!isValid(phone)) {
        return res.status(400).json({ msg: "Phone Number is Required" });
      }

      if (!isValidPhone(phone)) {
        return res.status(400).json({ msg: "Invalid Phone Number" });
      }

      let uniquePhone = await UserModel.findOne({
        phone,
        _id: { $ne: req.userId },
      });
      if (uniquePhone) {
        return res.status(400).json({ msg: "Phone Number Already Exists" });
      }
      updatedData.phone = phone;
    }

    if (password !== undefined) {
      if (!isValid(password)) {
        return res.status(400).json({ msg: "Password is Required" });
      }

      if (!isValidPassword(password)) {
        return res.status(400).json({ msg: "Invalid Password" });
      }

      let hashedPassword = await bcrypt.hash(password, 10);

      updatedData.password = hashedPassword;
    }

    let user = await UserModel.findByIdAndUpdate(req.userId, updatedData, {
      new: true,
    });

    if (!user) {
      return res.status(404).json({ msg: "User Not Found" });
    }

    user = user.toObject();
    delete user.password;

    return res.status(200).json({ msg: "Profile Updated Successfully", user });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ msg: "Internal Server Error" });
  }
};

module.exports = { signupUser, loginUser, getProfile, updateProfile };
