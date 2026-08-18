const jwt = require("jsonwebtoken");

/**
 * @param {string} id     - Mongo _id of the admin or user
 * @param {string} role   - "admin" or "user"
 */
function generateToken(id, role) {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

module.exports = generateToken;
