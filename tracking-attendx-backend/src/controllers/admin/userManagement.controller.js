const bcrypt = require("bcryptjs");
const User = require("../../models/user.model");
const { sendCredentialsEmail } = require("../../utils/sendEmail.util");

// POST /api/admin/users
// Admin naya user create karta hai — name, email, password, department.
// Password admin khud set karta hai, hash karke DB me store hota hai,
// aur plaintext email se user ko bhej diya jaata hai taaki wo login
// kar sake.
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, department } = req.body;

    if (!name || !email || !password || !department) {
      return res.status(400).json({
        success: false,
        msg: "name, email, password and department are all required",
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, msg: "A user with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      department,
      createdBy: req.user.id,
    });

    // Email bhejna best-effort hai — agar SMTP fail ho jaaye to bhi
    // user record create ho chuka hoga (admin dashboard se dubara
    // "resend credentials" kiya ja sakta hai — neeche wala endpoint).
    let emailStatus = "sent";
    try {
      await sendCredentialsEmail({
        to: user.email,
        name: user.name,
        email: user.email,
        password, // plaintext — sirf email ke liye, DB me hashed hi hai
        department: user.department,
      });
    } catch (emailErr) {
      console.error("CREATE USER — EMAIL SEND FAILED:", emailErr.message);
      emailStatus = "failed";
    }

    return res.status(201).json({
      success: true,
      msg: emailStatus === "sent"
        ? "User created and credentials emailed successfully"
        : "User created, but the credentials email failed to send — use 'resend credentials' to try again",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        department: user.department,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("CREATE USER ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// GET /api/admin/users
// Saare users ki list — optional ?department= aur ?search= filters
exports.getAllUsers = async (req, res) => {
  try {
    const { department, search } = req.query;
    const query = {};

    if (department) query.department = department;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const users = await User.find(query).sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: users.length, data: users });
  } catch (error) {
    console.error("GET ALL USERS ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// GET /api/admin/users/:id
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, msg: "User not found" });

    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error("GET USER BY ID ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// PUT /api/admin/users/:id
// name, department, isActive edit kar sakte hain. Password sirf tabhi
// update hota hai jab body me diya gaya ho (naya password ho to email
// bhi chala jaata hai). Email address change karna allow nahi kiya
// (login identity hai) — agar chahiye to yahan aasan se add ho sakta hai.
exports.updateUser = async (req, res) => {
  try {
    const { name, department, isActive, password } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, msg: "User not found" });

    if (name !== undefined) user.name = name;
    if (department !== undefined) user.department = department;
    if (isActive !== undefined) user.isActive = isActive;

    let passwordChanged = false;
    if (password) {
      user.password = await bcrypt.hash(password, 10);
      passwordChanged = true;
    }

    await user.save();

    if (passwordChanged) {
      try {
        await sendCredentialsEmail({
          to: user.email,
          name: user.name,
          email: user.email,
          password,
          department: user.department,
        });
      } catch (emailErr) {
        console.error("UPDATE USER — EMAIL SEND FAILED:", emailErr.message);
      }
    }

    return res.status(200).json({
      success: true,
      msg: "User updated successfully",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        department: user.department,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("UPDATE USER ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// DELETE /api/admin/users/:id
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, msg: "User not found" });

    return res.status(200).json({ success: true, msg: "User deleted successfully" });
  } catch (error) {
    console.error("DELETE USER ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// POST /api/admin/users/:id/resend-credentials
// Agar create/update ke waqt email fail ho gaya tha, to admin isse
// dobara try kar sakta hai — lekin naya random password generate
// karke bhejta hai (kyunki original plaintext password DB me store
// nahi hota, sirf hash hota hai).
exports.resendCredentials = async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword) {
      return res.status(400).json({ success: false, msg: "newPassword is required to resend credentials" });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, msg: "User not found" });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    await sendCredentialsEmail({
      to: user.email,
      name: user.name,
      email: user.email,
      password: newPassword,
      department: user.department,
    });

    return res.status(200).json({ success: true, msg: "Credentials resent successfully" });
  } catch (error) {
    console.error("RESEND CREDENTIALS ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};
