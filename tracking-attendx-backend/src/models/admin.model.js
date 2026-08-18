const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    isActive: { type: Boolean, default: true },

    // Yeh field hamesha same constant value ke saath hai aur DB-level
    // unique index rakhta hai — isse MongoDB khud guarantee kar deta hai
    // ki is collection me kabhi bhi ek se zyada Admin document insert
    // nahi ho sakta, chahe do "register" requests bilkul same time
    // (race condition) par kyun na aa jaayein. Yehi asli "sirf ek hi
    // admin" wali guarantee hai — sirf application-level check kaafi
    // nahi hota.
    singletonKey: { type: String, default: "ONLY_ADMIN_ALLOWED", unique: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Admin", adminSchema);
