const express = require("express");
const router = express.Router();
const { 
  createUser, 
  getUsers, 
  toggleUserStatus, 
  deleteUser,
  resetPassword,
  changeUserRole,
  updateUserAdmin,
  updateUser,
  bulkCreateUsers// <--- The new update controller
} = require("../controllers/userController");
const authMiddleware = require("../middleware/authMiddleware");

// Standard CRUD
router.get("/", authMiddleware, getUsers);
router.post("/create", authMiddleware, createUser);
router.patch("/update/:id", authMiddleware, updateUser); // <--- Added for the Edit Modal
router.delete("/:id", authMiddleware, deleteUser);

// Specialized Updates
router.patch("/status/:id", authMiddleware, toggleUserStatus);
router.patch("/change-role/:id", authMiddleware, changeUserRole);
router.patch("/update-parent-admin", authMiddleware, updateUserAdmin);
router.post("/reset-password", authMiddleware, resetPassword);
router.post("/bulk-create", authMiddleware, bulkCreateUsers);

module.exports = router;