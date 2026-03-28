const express = require("express");
const { pool } = require("../db");

const router = express.Router();

router.post("/login", async (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password || !role)
    return res.status(400).json({ error: "Missing credentials" });

  const result = await pool.query(
    "SELECT * FROM users WHERE username = $1",
    [username]
  );
  const user = result.rows[0];

  if (!user || user.password !== password || user.role !== role)
    return res.status(401).json({ error: "Invalid credentials" });

  req.session.userId = user.id;
  req.session.role = user.role;
  req.session.name = user.name;

  res.json({
    success: true,
    user: { id: user.id, username: user.username, role: user.role, name: user.name, regNo: user.reg_no || null },
  });
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => res.json({ message: "Logged out" }));
});

router.get("/me", async (req, res) => {
  if (!req.session.userId)
    return res.status(401).json({ error: "Not authenticated" });

  const result = await pool.query("SELECT * FROM users WHERE id = $1", [req.session.userId]);
  const user = result.rows[0];
  if (!user) return res.status(401).json({ error: "Session expired" });

  res.json({ id: user.id, username: user.username, role: user.role, name: user.name, regNo: user.reg_no || null });
});

module.exports = router;
