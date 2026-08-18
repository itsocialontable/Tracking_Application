const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");
const { getSyncStatus } = require("../controllers/sync/sync.controller");

router.use(protect);

router.get("/status", getSyncStatus);

module.exports = router;
