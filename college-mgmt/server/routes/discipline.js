const express = require("express");
const { pool } = require("../db");

const router = express.Router();

router.get("/count", async (req, res) => {
  const { date } = req.query;
  const result = await pool.query("SELECT * FROM discipline");
  let flags = result.rows;
  if (date) flags = flags.filter((f) => new Date(f.timestamp).toISOString().split("T")[0] === date);
  res.json({ count: flags.length });
});

router.get("/", async (req, res) => {
  const { regNo, date, reportedBy } = req.query;
  let query = "SELECT d.*, s.name as student_name FROM discipline d LEFT JOIN students s ON d.reg_no=s.reg_no WHERE 1=1";
  const params = [];
  if (regNo) { params.push(regNo); query += ` AND d.reg_no=$${params.length}`; }
  if (reportedBy) { params.push(reportedBy); query += ` AND d.reported_by=$${params.length}`; }
  query += " ORDER BY d.timestamp DESC";

  const result = await pool.query(query, params);
  let rows = result.rows;
  if (date) rows = rows.filter((r) => new Date(r.timestamp).toISOString().split("T")[0] === date);
  res.json(rows.map((r) => ({ id: r.id, regNo: r.reg_no, studentName: r.student_name, violationType: r.violation_type, reportedBy: r.reported_by, reportedByRole: r.reported_by_role, notes: r.notes, timestamp: r.timestamp })));
});

router.post("/", async (req, res) => {
  const { regNo, violationType, notes } = req.body;
  if (!regNo || !violationType) return res.status(400).json({ error: "Missing required fields" });

  const stuResult = await pool.query("SELECT * FROM students WHERE reg_no=$1", [regNo]);
  if (!stuResult.rows.length) return res.status(404).json({ error: "Student not found" });

  let reporterName = req.session.name || "Unknown";
  let reporterRole = req.session.role || "teacher";

  if (req.session.userId) {
    const userResult = await pool.query("SELECT * FROM users WHERE id=$1", [req.session.userId]);
    if (userResult.rows.length) {
      reporterName = userResult.rows[0].name;
      reporterRole = userResult.rows[0].role;
    }
  }

  const result = await pool.query(
    "INSERT INTO discipline (reg_no, violation_type, reported_by, reported_by_role, notes) VALUES ($1,$2,$3,$4,$5) RETURNING *",
    [regNo, violationType, reporterName, reporterRole, notes || null]
  );
  const flag = result.rows[0];
  res.status(201).json({ id: flag.id, regNo: flag.reg_no, studentName: stuResult.rows[0].name, violationType: flag.violation_type, reportedBy: flag.reported_by, reportedByRole: flag.reported_by_role, notes: flag.notes, timestamp: flag.timestamp });
});

module.exports = router;
