// src/utils/sendEmail.util.js — naye employee ko login credentials
// email karta hai.
//
// Priority order (bilkul us dusre AttendX project jaisa jo already
// production me kaam kar raha hai):
//   1) Resend HTTP API (RESEND_API_KEY set hai) — plain HTTPS call hai,
//      isliye Render/AWS/Railway kahin bhi kaam karta hai (SMTP ports
//      block hone ka koi risk nahi).
//   2) SMTP/nodemailer — fallback, agar SMTP_HOST/SMTP_USER/SMTP_PASS
//      set hain (local/dev ke liye, jaha SMTP block nahi hota).
//   3) Console log — agar dono me se kuch bhi set nahi hai, crash nahi
//      hota, bas console me credentials print ho jaate hain (dev safety net).
//
// NOTE: `resend` npm package use nahi kiya — seedha fetch() se Resend
// ki REST API call ki hai. Isse ek extra dependency bhi nahi chahiye
// (Node 18+ me fetch built-in hai), aur yehi approach dusre project
// me already tested/working hai.

const RESEND_CONFIGURED = !!process.env.RESEND_API_KEY;

const SMTP_CONFIGURED = !!(
  process.env.SMTP_HOST &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASS
);

let transporter = null;
if (SMTP_CONFIGURED) {
  // Lazy require — agar SMTP configure hi nahi hai to nodemailer
  // dependency load karne ki bhi zaroorat nahi.
  const nodemailer = require("nodemailer");
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function buildHtml({ appName, name, email, password, department, loginUrl }) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #eee; border-radius: 8px;">
      <h2 style="color: #2b6cb0;">Welcome to ${appName}</h2>
      <p>Hi ${name},</p>
      <p>Your account has been created. Here are your login details:</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <tr><td style="padding: 6px 0; color: #555;">Email</td><td style="padding: 6px 0; font-weight: bold;">${email}</td></tr>
        <tr><td style="padding: 6px 0; color: #555;">Password</td><td style="padding: 6px 0; font-weight: bold;">${password}</td></tr>
        <tr><td style="padding: 6px 0; color: #555;">Department</td><td style="padding: 6px 0; font-weight: bold;">${department}</td></tr>
      </table>
      ${loginUrl ? `<p><a href="${loginUrl}" style="background:#2b6cb0;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;">Login Now</a></p>` : ""}
      <p style="color: #888; font-size: 12px; margin-top: 24px;">
        For security, please do not share this email with anyone. If you did not expect this account, contact your administrator.
      </p>
    </div>
  `;
}

// ── Resend (HTTP API) — preferred sender ────────────────────────────
async function sendViaResend(toEmail, subject, html) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "Attendance System <onboarding@resend.dev>",
      to: [toEmail],
      subject,
      html,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Resend API error (${res.status}): ${errBody}`);
  }
  return true;
}

// ── SMTP — fallback sender (local/dev) ──────────────────────────────
async function sendViaSmtp(toEmail, subject, html) {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: toEmail,
    subject,
    html,
  });
  return true;
}

/**
 * Naye user ko uska login credentials email karta hai.
 * Password yahan PLAINTEXT me bheja jaata hai kyunki user ko wahi
 * password use karke login karna hai — DB me ye hamesha hashed
 * (bcrypt) hi store hota hai, sirf email me ek-baar plaintext jaata hai.
 *
 * Returns true agar email actually chali gayi, false agar sirf
 * console fallback hua (koi provider configured nahi, ya dono fail
 * ho gaye) — calling controller isko log/response me use kar sakta hai.
 */
async function sendCredentialsEmail({ to, name, email, password, department }) {
  const appName = process.env.EMAIL_FROM_NAME || "Attendance System";
  const loginUrl = process.env.FRONTEND_URL || "";
  const subject = `Your ${appName} account has been created`;
  const html = buildHtml({ appName, name, email, password, department, loginUrl });

  if (RESEND_CONFIGURED) {
    try {
      await sendViaResend(to, subject, html);
      console.log(`\n📧 Credentials email sent via Resend to ${to}\n`);
      return true;
    } catch (err) {
      console.error(`❌ Resend failed for ${to}:`, err.message);
      // fall through to SMTP if configured
    }
  }

  if (SMTP_CONFIGURED) {
    try {
      await sendViaSmtp(to, subject, html);
      console.log(`\n📧 Credentials email sent via SMTP to ${to}\n`);
      return true;
    } catch (err) {
      console.error(`❌ SMTP failed for ${to}:`, err.message);
    }
  }

  if (!RESEND_CONFIGURED && !SMTP_CONFIGURED) {
    console.log(`\n📧 [No email provider configured] Credentials for ${to} — password: ${password}\n`);
  } else {
    console.log(`\n📧 [FALLBACK after send failure] Credentials for ${to} — password: ${password}\n`);
  }
  return false;
}

module.exports = { sendCredentialsEmail };
