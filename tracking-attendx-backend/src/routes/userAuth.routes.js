const express = require("express");
const router = express.Router();
const { loginUser, logoutUser, getMyProfile } = require("../controllers/auth/userAuth.controller");
const protect = require("../middleware/auth.middleware");

router.post("/login", loginUser);
router.post("/logout", protect, logoutUser);
router.get("/me", protect, getMyProfile);

module.exports = router;
