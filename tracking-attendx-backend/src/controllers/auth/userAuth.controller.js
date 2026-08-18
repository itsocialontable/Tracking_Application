const bcrypt = require("bcryptjs");
const User = require("../../models/user.model");
const generateToken = require("../../utils/generateToken.util");

// POST /api/auth/login
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, msg: "email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
    if (!user) {
      return res.status(401).json({ success: false, msg: "Invalid email or password" });
    }

    if (user.isActive === false) {
      return res.status(403).json({ success: false, msg: "Your account has been deactivated. Contact your admin." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, msg: "Invalid email or password" });
    }

    const token = generateToken(user._id, "user");

    return res.status(200).json({
      success: true,
      msg: "Login successful",
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          department: user.department,
        },
        // screenshot interval login response me hi bhej diya, taaki
        // frontend ko iske liye alag se koi API hit na karni pade
        config: {
          screenshotIntervalMinutes: Number(process.env.SCREENSHOT_INTERVAL_MINUTES || 5),
        },
      },
    });
  } catch (error) {
    console.error("USER LOGIN ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// POST /api/auth/logout
// JWT stateless hota hai, isliye backend me koi token/session store
// nahi hota jise "invalidate" karna pade. Ye API sirf ek confirmation
// response deti hai — asli logout frontend khud karta hai token
// (localStorage/cookie) delete karke. Route protected rakha hai taaki
// pata rahe kaunse user ne logout kiya (agar future me activity log
// ya "last logout" jaisi cheez chahiye ho to yahi jagah hai add karne ki).
exports.logoutUser = async (req, res) => {
  return res.status(200).json({
    success: true,
    msg: "Logout successful. Please remove the token on the client side.",
  });
};
// GET /api/auth/me
exports.getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, msg: "User not found" });

    return res.status(200).json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        department: user.department,
      },
    });
  } catch (error) {
    console.error("GET MY PROFILE ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};
