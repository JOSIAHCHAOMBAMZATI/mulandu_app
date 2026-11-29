const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const pool = require("../db/pool");
const requireAuth = require("../middleware/auth");

const router = express.Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false });

function issueToken(user) {
  return jwt.sign(
    { sub: user.user_id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );
}

router.post("/register", authLimiter, async (req, res, next) => {
  try {
    const { full_name, email, password } = req.body || {};
    if (!full_name || !email || !password || String(password).length < 10) {
      return res.status(400).json({ error: "Full name, email and a password of at least 10 characters are required." });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const passwordHash = await bcrypt.hash(String(password), 12);
    const result = await pool.query(
      "INSERT INTO users (full_name, email, password_hash) VALUES ($1, $2, $3) RETURNING user_id, full_name, email, role",
      [String(full_name).trim(), normalizedEmail, passwordHash]
    );
    const user = result.rows[0];
    return res.status(201).json({ user, token: issueToken(user) });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "An account with that email already exists." });
    return next(error);
  }
});

router.post("/login", authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: "Email and password are required." });

    const result = await pool.query(
      "SELECT user_id, full_name, email, role, password_hash FROM users WHERE email = $1",
      [String(email).trim().toLowerCase()]
    );
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(String(password), user.password_hash))) {
      return res.status(401).json({ error: "Email or password is incorrect." });
    }

    const publicUser = { user_id: user.user_id, full_name: user.full_name, email: user.email, role: user.role };
    return res.json({ user: publicUser, token: issueToken(publicUser) });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT user_id, full_name, email, role FROM users WHERE user_id = $1",
      [req.user.sub]
    );
    if (!result.rowCount) return res.status(401).json({ error: "Account no longer exists." });
    return res.json({ user: result.rows[0] });
  } catch (error) { return next(error); }
});

module.exports = router;
