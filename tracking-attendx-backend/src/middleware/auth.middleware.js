const jwt = require("jsonwebtoken");
const Admin = require("../models/admin.model");
const User = require("../models/user.model");

/**
 * Bearer token verify karta hai aur req.user = { id, role } set karta hai.
 * Admin ho ya normal User, dono isi middleware se guzarte hain — role
 * field se aage differentiate hota hai (isAdmin.middleware.js me).
 */
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, msg: "No token provided" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    let account = null;
    if (decoded.role === "admin") {
      account = await Admin.findById(decoded.id);
    } else {
      account = await User.findById(decoded.id);
    }

    if (!account || account.isActive === false) {
      return res.status(401).json({ success: false, msg: "Account not found or deactivated" });
    }

    req.user = { id: decoded.id, role: decoded.role, account };
    next();
  } catch (err) {
    return res.status(401).json({ success: false, msg: "Invalid or expired token" });
  }
}

module.exports = protect;
