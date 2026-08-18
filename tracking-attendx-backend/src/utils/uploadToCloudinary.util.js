const cloudinary = require("../config/cloudinary.config");
const fs = require("fs");

/**
 * Local temp file ko Cloudinary pe upload karta hai aur usko delete
 * kar deta hai (chahe upload safal ho ya fail).
 * @param {string} filePath - multer se mila local temp file path
 * @param {string} mimetype - req.file.mimetype
 * @param {string} folder   - Cloudinary folder path
 */
async function uploadToCloudinary(filePath, mimetype, folder) {
  const isVideo = mimetype && mimetype.startsWith("video/");

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      resource_type: isVideo ? "video" : "image",
    });
    return result;
  } finally {
    fs.unlink(filePath, () => {}); // temp file cleanup, error ignore karo
  }
}

module.exports = uploadToCloudinary;
