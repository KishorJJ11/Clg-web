const express = require("express");
const { pool } = require("../db");

const router = express.Router();

router.get("/", async (req, res) => {
  const { department, year, section, search } = req.query;
  let query = "SELECT * FROM students WHERE 1=1";
  const params = [];
  if (department) { params.push(department); query += ` AND department = $${params.length}`; }
  if (year) { params.push(year); query += ` AND year = $${params.length}`; }
  if (section) { params.push(section); query += ` AND section = $${params.length}`; }
  if (search) { params.push(`%${search}%`); query += ` AND name ILIKE $${params.length}`; }
  query += " ORDER BY name";
  const result = await pool.query(query, params);
  res.json(result.rows);
});

router.post("/", async (req, res) => {
  const { regNo, name, department, year, section, email, phone } = req.body;
  if (!regNo || !name || !department || !year || !section)
    return res.status(400).json({ error: "Missing required fields" });
  try {
    const result = await pool.query(
      "INSERT INTO students (reg_no, name, department, year, section, email, phone) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *",
      [regNo, name, department, year, section, email || null, phone || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (e) {
    if (e.code === "23505") return res.status(400).json({ error: "Register number already exists" });
    res.status(500).json({ error: "Failed to create student" });
  }
});

router.get("/:regNo", async (req, res) => {
  const { regNo } = req.params;
  const sResult = await pool.query("SELECT * FROM students WHERE reg_no = $1", [regNo]);
  if (!sResult.rows.length) return res.status(404).json({ error: "Student not found" });
  const student = sResult.rows[0];

  const attResult = await pool.query("SELECT * FROM attendance WHERE reg_no = $1 ORDER BY date DESC, timestamp DESC", [regNo]);
  const discResult = await pool.query("SELECT * FROM discipline WHERE reg_no = $1 ORDER BY timestamp DESC", [regNo]);

  const attendance = attResult.rows;
  const discipline = discResult.rows;

  const presentCount = attendance.filter((r) => r.status === "present").length;
  const attendancePercentage = attendance.length > 0 ? Math.round((presentCount / attendance.length) * 1000) / 10 : 0;

  const today = new Date().toISOString().split("T")[0];
  const todayFlags = discipline.filter((f) => new Date(f.timestamp).toISOString().split("T")[0] === today);

  const toFlag = (f) => ({ id: f.id, regNo: f.reg_no, studentName: student.name, violationType: f.violation_type, reportedBy: f.reported_by, reportedByRole: f.reported_by_role, notes: f.notes, timestamp: f.timestamp });
  const toAtt = (a) => ({ id: a.id, regNo: a.reg_no, studentName: student.name, status: a.status, date: a.date, hour: a.hour, department: a.department, year: a.year, section: a.section, markedBy: a.marked_by, timestamp: a.timestamp });

  res.json({ student: { regNo: student.reg_no, name: student.name, department: student.department, year: student.year, section: student.section, email: student.email, phone: student.phone }, attendancePercentage, attendanceRecords: attendance.map(toAtt), disciplineFlags: discipline.map(toFlag), todayFlags: todayFlags.map(toFlag) });
});

router.put("/:regNo", async (req, res) => {
  const { regNo } = req.params;
  const { name, department, year, section, email, phone } = req.body;
  const result = await pool.query(
    "UPDATE students SET name=$1, department=$2, year=$3, section=$4, email=$5, phone=$6 WHERE reg_no=$7 RETURNING *",
    [name, department, year, section, email || null, phone || null, regNo]
  );
  if (!result.rows.length) return res.status(404).json({ error: "Student not found" });
  res.json(result.rows[0]);
});

router.delete("/:regNo", async (req, res) => {
  const { regNo } = req.params;
  await pool.query("DELETE FROM attendance WHERE reg_no=$1", [regNo]);
  await pool.query("DELETE FROM discipline WHERE reg_no=$1", [regNo]);
  await pool.query("DELETE FROM students WHERE reg_no=$1", [regNo]);
  res.json({ message: "Student deleted" });
});

module.exports = router;
