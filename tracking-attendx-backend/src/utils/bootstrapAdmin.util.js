const bcrypt = require("bcryptjs");
const Admin = require("../models/admin.model");

/**
 * Agar DB me koi bhi Admin nahi hai, to .env me diye FIRST_ADMIN_*
 * values se ek Admin account automatically bana deta hai. Isse
 * deploy karte hi ek guaranteed login mil jaata hai, chahe DB bilkul
 * khaali ho — kisi manual DB insert ki zarurat nahi.
 */
async function bootstrapFirstAdmin() {
  const existingCount = await Admin.countDocuments();
  if (existingCount > 0) return;

  const name = process.env.FIRST_ADMIN_NAME;
  const email = process.env.FIRST_ADMIN_EMAIL;
  const password = process.env.FIRST_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    console.warn(
      "⚠️  No admin exists yet, and FIRST_ADMIN_* env vars are not fully set — skipping bootstrap. Set FIRST_ADMIN_NAME, FIRST_ADMIN_EMAIL, FIRST_ADMIN_PASSWORD to auto-create the first admin."
    );
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await Admin.create({ name, email: email.toLowerCase(), password: hashedPassword });

  console.log(`✅ First admin account created — login with: ${email}`);
}

module.exports = bootstrapFirstAdmin;
