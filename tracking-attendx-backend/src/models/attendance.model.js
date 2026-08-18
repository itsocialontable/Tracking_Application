const mongoose = require("mongoose");

// Ek "screenshot" document — har 5 minute (ya jo bhi interval set ho)
// par frontend/agent isi shape ka ek entry upload karega.
const screenshotSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String }, // Cloudinary public_id, delete karne ke liye
    takenAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

// Ek "break" entry — user break start karta hai to naya entry bnta
// hai (endedAt null rehta hai), break end karte waqt usi entry me
// endedAt aur durationMinutes fill hota hai.
const breakSchema = new mongoose.Schema(
  {
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, default: null },
    durationMinutes: { type: Number, default: 0 },
  },
  { _id: true }
);

const attendanceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    // "YYYY-MM-DD" format me store karte hain taaki ek user ka ek din
    // me sirf ek hi active session assume kiya ja sake, aur date-wise
    // query/report banana aasan rahe.
    date: { type: String, required: true, index: true },

    checkInAt: { type: Date, required: true },
    checkOutAt: { type: Date, default: null },

    // Checkout hone ke baad calculate hota hai — total minutes jitni
    // der user checked-in raha.
    workingMinutes: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ["checked_in", "checked_out"],
      default: "checked_in",
      index: true,
    },

    screenshots: [screenshotSchema],
    breaks: [breakSchema],
  },
  { timestamps: true }
);

// Ek user ek din me ek hi "checked_in" session rakh sake — isse
// accidental double check-in rokne me madad milti hai (application
// layer me bhi check hoga, ye ek extra safety net hai).
attendanceSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
