const multer = require("multer");
const os = require("os");

// Temp disk storage — cloudinary upload ke baad file turant delete
// ho jaati hai (uploadToCloudinary.util.js dekho).
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, os.tmpdir()),
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + "-" + file.originalname);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB — sirf screenshots ke liye kaafi
});

module.exports = upload;
