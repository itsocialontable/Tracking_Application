const express = require("express");
const router = express.Router();
const {
  registerAdmin,
  loginAdmin,
  getAdminProfile,
} = require("../controllers/admin/adminAuth.controller");
const protect = require("../middleware/auth.middleware");
const isAdmin = require("../middleware/isAdmin.middleware");

// frontend seedha /register call karega. Agar admin already ban chuka
// hai, ye API khud hi 403 ke saath "Admin already exists..." bata degi —
// alag se "exists" check karne ki zaroorat nahi.
router.post("/register", registerAdmin);
router.post("/login", loginAdmin);
router.get("/me", protect, isAdmin, getAdminProfile);

module.exports = router;
