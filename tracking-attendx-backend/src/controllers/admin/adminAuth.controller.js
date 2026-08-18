const bcrypt = require("bcryptjs");
const Admin = require("../../models/admin.model");
const generateToken = require("../../utils/generateToken.util");

// POST /api/admin/register
// Sirf EK hi baar chalta hai. Agar DB me pehle se koi bhi Admin
// maujood hai to yeh seedha 403 ke saath "already exists" bata deta
// hai — frontend isi response se decide kar sakta hai ki register
// band karke login dikhana hai. Alag se "exists" check API ki
// zaroorat nahi ("sirf ek hi admin" wala rule yahin, aur Admin model
// me singletonKey ke zariye DB level par bhi enforce hota hai, taaki
// race condition me bhi 2 admin kabhi na ban paayein).
exports.registerAdmin = async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        msg: "name, email, password and confirmPassword are all required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        msg: "password must be at least 6 characters long",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        msg: "password and confirmPassword do not match",
      });
    }

    const existingCount = await Admin.countDocuments();
    if (existingCount > 0) {
      return res.status(403).json({
        success: false,
        msg: "Admin already exists. Only one admin account is allowed, and registration is now closed.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await Admin.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
    });

    const token = generateToken(admin._id, "admin");

    return res.status(201).json({
      success: true,
      msg: "Admin registered successfully",
      data: {
        token,
        admin: { id: admin._id, name: admin.name, email: admin.email },
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(403).json({
        success: false,
        msg: "Admin already exists. Only one admin account is allowed, and registration is now closed.",
      });
    }
    console.error("ADMIN REGISTER ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// POST /api/admin/login
exports.loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, msg: "email and password are required" });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() }).select("+password");
    if (!admin || admin.isActive === false) {
      return res.status(401).json({ success: false, msg: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, msg: "Invalid email or password" });
    }

    const token = generateToken(admin._id, "admin");

    return res.status(200).json({
      success: true,
      msg: "Login successful",
      data: {
        token,
        admin: { id: admin._id, name: admin.name, email: admin.email },
      },
    });
  } catch (error) {
    console.error("ADMIN LOGIN ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// GET /api/admin/me
exports.getAdminProfile = async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.id);
    if (!admin) return res.status(404).json({ success: false, msg: "Admin not found" });

    return res.status(200).json({
      success: true,
      data: { id: admin._id, name: admin.name, email: admin.email },
    });
  } catch (error) {
    console.error("GET ADMIN PROFILE ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};
