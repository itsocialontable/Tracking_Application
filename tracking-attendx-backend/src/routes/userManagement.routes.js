const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");
const isAdmin = require("../middleware/isAdmin.middleware");
const {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  resendCredentials,
} = require("../controllers/admin/userManagement.controller");

router.use(protect, isAdmin); // is poori file ki saari routes admin-only hain

router.post("/", createUser);
router.get("/", getAllUsers);
router.get("/:id", getUserById);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);
router.post("/:id/resend-credentials", resendCredentials);

module.exports = router;
