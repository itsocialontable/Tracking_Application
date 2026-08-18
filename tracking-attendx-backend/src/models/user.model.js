const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    department: { type: String, required: true, trim: true },

    // Kis admin ne is user ko create kiya tha
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },

    isActive: { type: Boolean, default: true },

    // Password ko force-change karwane ke liye (optional feature) —
    // agar chaho to frontend pe "pehli baar login par password badlo"
    // wala flow bana sakte ho isi field ke sahaare. Default false rakha
    // hai taaki abhi ke liye simple rahe.
    mustChangePassword: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
