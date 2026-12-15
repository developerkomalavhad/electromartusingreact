const express = require("express");
const { pool } = require("../db");
const { protect, adminOnly } = require("../middleware/auth");
const { validateUserStatus } = require("../middleware/validation");

const router = express.Router();

router.get("/", protect, adminOnly, async (req, res, next) => {
  try {
    const [users] = await pool.execute(
      `SELECT id AS _id, id, name, email, role, status,
              created_at AS createdAt, updated_at AS updatedAt
       FROM users ORDER BY created_at DESC`
    );
    res.json(users);
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/status", protect, adminOnly, validateUserStatus, async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(404).json({ message: "User not found" });
  }

  try {
    const [result] = await pool.execute(
      "UPDATE users SET status = ? WHERE id = ?",
      [req.body.status, id]
    );

    if (result.affectedRows === 0) {
      const [existing] = await pool.execute("SELECT id FROM users WHERE id = ?", [id]);
      if (existing.length === 0) {
        return res.status(404).json({ message: "User not found" });
      }
    }

    const [users] = await pool.execute(
      `SELECT id AS _id, id, name, email, role, status,
              created_at AS createdAt, updated_at AS updatedAt
       FROM users WHERE id = ?`,
      [id]
    );
    res.json(users[0]);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
