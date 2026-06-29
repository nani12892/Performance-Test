const express = require("express");
const bodyParser = require("body-parser");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;
const USERS_FILE = path.join(__dirname, "users.json");

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// Helper: read users from JSON file
function readUsers() {
  try {
    const data = fs.readFileSync(USERS_FILE, "utf8");
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

// Helper: write users to JSON file
function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// ============================================================
// POST /api/register  –  Sign-Up Endpoint
// ============================================================
app.post("/api/register", (req, res) => {
  const { username, email, password, confirmPassword } = req.body;

  const errors = [];

  // --- Server-side validation ---

  // 1. Username: required, min 3 / max 20 characters
  if (!username || username.trim().length === 0) {
    errors.push("Username is required.");
  } else if (username.trim().length < 3 || username.trim().length > 20) {
    errors.push("Username must be between 3 and 20 characters.");
  }

  // 2. Username uniqueness check
  const users = readUsers();
  const usernameTaken = users.some(
    (u) => u.username.toLowerCase() === username.trim().toLowerCase(),
  );
  if (usernameTaken) {
    errors.push("Username is already taken.");
  }

  // 3. Email: required, valid format
  if (!email || email.trim().length === 0) {
    errors.push("Email is required.");
  } else {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      errors.push("Please enter a valid email address.");
    }
  }

  // 4. Password: required, strength rule (≥8 chars, 1 number, 1 special)
  if (!password || password.length === 0) {
    errors.push("Password is required.");
  } else if (password.length < 8) {
    errors.push("Password must be at least 8 characters long.");
  } else {
    const hasNumber = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
    if (!hasNumber || !hasSpecial) {
      errors.push(
        "Password must contain at least 1 number and 1 special character.",
      );
    }
  }

  // If there are validation errors, respond with them
  if (errors.length > 0) {
    return res.status(400).json({ success: false, errors });
  }

  const newUser = {
    id: Date.now(),
    username: username.trim(),
    email: email.trim(),
    password: password, // ← plain text!
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  writeUsers(users);

  return res.status(201).json({
    success: true,
    message: `Welcome, ${newUser.username}! Your account has been created.`,
  });
});

// ============================================================
// POST /api/login  –  Sign-In Endpoint
// ============================================================
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const users = readUsers();
  const user = users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
  );

  if (!user) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  // Plain-text comparison (consistent with Defect #3 – no hashing)
  if (user.password !== password) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  return res.json({
    success: true,
    message: `Welcome back, ${user.username}!`,
  });
});

// GET /api/users  –  List registered users (for demo / testing)
app.get("/api/users", (req, res) => {
  const users = readUsers();
  // Return users WITH passwords visible (part of Defect #3 exposure)
  res.json(users);
});

// Serve the sign-up page
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Start server
app.listen(PORT, () => {
  console.log(`\n  🚀  Sign-Up Server running at  http://localhost:${PORT}\n`);
});
