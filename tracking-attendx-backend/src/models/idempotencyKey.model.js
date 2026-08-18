const mongoose = require("mongoose");

// Mobile/desktop agent offline hone par logs local me queue karta hai
// aur baad me retry karta hai — agar network beech me hi drop ho jaaye
// (server ne save to kar liya, but response client tak na pahuncha),
// client wahi batch dobara bhej sakta hai. Isse duplicate entries na
// banein, isliye optional "Idempotency-Key" header support kiya hai:
// same key dobara aaye to hum logs dobara insert nahi karte, seedha
// pehle wala success response fir se de dete hain.
const idempotencyKeySchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    insertedCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Ek user ke liye ek key sirf ek hi baar process honi chahiye.
idempotencyKeySchema.index({ user: 1, key: 1 }, { unique: true });

module.exports = mongoose.model("IdempotencyKey", idempotencyKeySchema);
