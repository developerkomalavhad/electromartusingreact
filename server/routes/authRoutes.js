const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("../db");
const createToken = require("../utils/token");
const { protect } = require("../middleware/auth");
const { validateRegister, validateLogin } = require("../middleware/validation");

const router = express.Router();

function sendUser(res, user) {
  res.json({
    token: createToken(user),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    },
  });
}

router.post("/register", validateRegister, async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({ message: "Name, email, and 6 character password are required" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.execute(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name.trim(), email.trim().toLowerCase(), hashedPassword]
    );
    const [users] = await pool.execute(
      "SELECT id, name, email, role, status FROM users WHERE id = ?",
      [result.insertId]
    );
    res.status(201);
    sendUser(res, users[0]);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Email already registered" });
    }
    next(error);
  }
});

router.post("/login", validateLogin, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const [users] = await pool.execute(
      "SELECT id, name, email, password_hash, role, status FROM users WHERE email = ?",
      [email.trim().toLowerCase()]
    );
    const user = users[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (user.status !== "Active") {
      return res.status(403).json({ message: "Your account is blocked" });
    }

    sendUser(res, user);
  } catch (error) {
    next(error);
  }
});

router.get("/me", protect, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
