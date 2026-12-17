const router = require("express").Router();

const {
  signupUser,
  loginUser,
  getProfile,
  updateProfile,
} = require("../controllers/userController");

const { authentication, authorization } = require("../middlewares/auth");

router.post("/signup", signupUser);
router.post("/login", loginUser);

router.get("/profile", authentication, getProfile);
router.put("/update-profile", authentication, updateProfile);

module.exports = router;
