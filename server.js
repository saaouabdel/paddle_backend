import express from "express";
import bodyParser from "body-parser";
import fs from "fs";
import path from "path";
import cors from "cors";

// Simple Paddle webhook + check-status server
// NOTE: This package uses a small JSON file (users.json) for storage.
// IMPORTANT: On Vercel, the filesystem used by serverless functions is ephemeral
// and file changes are not guaranteed to persist. For reliable persistence use Render
// or a real database (Supabase, MongoDB Atlas, etc.). See README.md for details.

const app = express();
app.use(bodyParser.json());
app.use(cors());

const DATA_FILE = path.join(process.cwd(), "users.json");
function readUsers() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    return JSON.parse(raw || "{}");
  } catch (err) {
    return {};
  }
}
function writeUsers(obj) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(obj, null, 2));
}

// Initialize file if missing
if (!fs.existsSync(DATA_FILE)) {
  writeUsers({});
}

// Webhook endpoint for Paddle
app.post("/api/webhook", (req, res) => {
  const event = req.body;
  console.log("📩 Webhook received:", event.alert_name || event.alert || "(no name)");

  // Basic handling (store by email)
  const email = event.email || (event.passthrough ? (() => {
    try { return JSON.parse(event.passthrough).email } catch(e){ return null }
  })() : null);

  if (!email) {
    // A webhook without email -- respond 200 but log it
    console.log("⚠️  Webhook did not include an email. Raw payload saved to logs.");
    return res.sendStatus(200);
  }

  const users = readUsers();

  // Handle creation / successful payment -> mark active
  if (event.alert_name === "subscription_created" || event.alert_name === "payment_succeeded" || event.alert_name === "subscription_payment_succeeded") {
    users[email] = { active: true, plan: "pro", updatedAt: new Date().toISOString() };
    writeUsers(users);
    console.log(`✅ Marked ${email} as active`);
  }

  // Handle cancellations / failed payments -> mark inactive
  if (event.alert_name === "subscription_cancelled" || event.alert_name === "subscription_payment_failed" || event.alert_name === "subscription_lapsed") {
    users[email] = { active: false, plan: null, updatedAt: new Date().toISOString() };
    writeUsers(users);
    console.log(`❌ Marked ${email} as inactive`);
  }

  // You can expand this handler to handle more Paddle events per their docs
  res.sendStatus(200);
});

// Simple check-status endpoint used by your extension
app.get("/api/check-status", (req, res) => {
  const email = req.query.email;
  if (!email) return res.status(400).json({ error: "email query parameter required" });
  const users = readUsers();
  const user = users[email];
  if (user && user.active) return res.json({ active: true, plan: user.plan || "pro" });
  return res.json({ active: false, plan: "free" });
});

// Health endpoint
app.get("/api/health", (req, res) => res.json({ ok: true, now: new Date().toISOString() }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
