const router = require("express").Router();

const {
  getAllUsers,
  getUserById,
  blockUnblockUser,
  deleteUser,
  getPlatformStats,
} = require("../controllers/adminController");

const { authentication, authorization } = require("../middlewares/auth");

router.get("/all-users", authentication, authorization, getAllUsers);
router.get("/get-user/:id", authentication, authorization, getUserById);
router.put("/block-user/:id", authentication, authorization, blockUnblockUser);
router.delete("/delete-user/:id", authentication, authorization, deleteUser);
router.get("/platform-stats", authentication, authorization, getPlatformStats);

module.exports = router;
