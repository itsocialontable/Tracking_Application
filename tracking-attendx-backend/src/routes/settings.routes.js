const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");
const { updateProfile } = require("../controllers/settings/settings.controller");

router.use(protect);

router.put("/profile", updateProfile);

module.exports = router;
