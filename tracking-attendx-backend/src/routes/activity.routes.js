const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");
const {
  uploadActivityLogs,
  getAppUsage,
  getActivityLogsByDate,
} = require("../controllers/activity/activity.controller");

router.use(protect); // saari routes ke liye login zaroori hai

router.post("/logs", uploadActivityLogs);
router.get("/app-usage", getAppUsage);
router.get("/logs", getActivityLogsByDate);

module.exports = router;
