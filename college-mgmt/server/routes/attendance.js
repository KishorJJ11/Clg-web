const express = require("express");
const { pool } = require("../db");

const router = express.Router();

router.get("/summary", async (req, res) => {
  const date = req.query.date || new Date().toISOString().split("T")[0];
  const attResult = await pool.query("SELECT * FROM attendance WHERE date=$1", [date]);
  const stuResult = await pool.query("SELECT COUNT(*) FROM students");

  const records = attResult.rows;
  const uniqueStudents = new Set(records.map((r) => r.reg_no));
  const presentSet = new Set(records.filter((r) => r.status === "present").map((r) => r.reg_no));
  const presentCount = presentSet.size;
  const absentCount = uniqueStudents.size - presentCount;
  const percentage = uniqueStudents.size > 0 ? Math.round((presentCount / uniqueStudents.size) * 1000) / 10 : 0;

  res.json({ date, totalStudents: parseInt(stuResult.rows[0].count), presentCount, absentCount, percentage });
});

router.get("/export", async (req, res) => {
  const { department, year, section, startDate, endDate } = req.query;
  let query = "SELECT a.*, s.name FROM attendance a LEFT JOIN students s ON a.reg_no=s.reg_no WHERE 1=1";
  const params = [];
  if (department) { params.push(department); query += ` AND a.department=$${params.length}`; }
  if (year) { params.push(year); query += ` AND a.year=$${params.length}`; }
  if (section) { params.push(section); query += ` AND a.section=$${params.length}`; }
  if (startDate) { params.push(startDate); query += ` AND a.date>=$${params.length}`; }
  if (endDate) { params.push(endDate); query += ` AND a.date<=$${params.length}`; }
  query += " ORDER BY a.date DESC, a.reg_no";

  const result = await pool.query(query, params);
  const csv = [
    "Register No,Name,Department,Year,Section,Date,Hour,Status,Marked By,Timestamp",
    ...result.rows.map((r) =>
      [`"${r.reg_no}"`, `"${r.name || ""}"`, `"${r.department || ""}"`, `"${r.year || ""}"`, `"${r.section || ""}"`, `"${r.date}"`, `"${r.hour}"`, `"${r.status}"`, `"${r.marked_by || ""}"`, `"${new Date(r.timestamp).toISOString()}"`].join(",")
    ),
  ].join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", 'attachment; filename="attendance_export.csv"');
  res.send(csv);
});

router.get("/", async (req, res) => {
  const { regNo, department, year, section, date } = req.query;
  let query = "SELECT a.*, s.name as student_name FROM attendance a LEFT JOIN students s ON a.reg_no=s.reg_no WHERE 1=1";
  const params = [];
  if (regNo) { params.push(regNo); query += ` AND a.reg_no=$${params.length}`; }
  if (department) { params.push(department); query += ` AND a.department=$${params.length}`; }
  if (year) { params.push(year); query += ` AND a.year=$${params.length}`; }
  if (section) { params.push(section); query += ` AND a.section=$${params.length}`; }
  if (date) { params.push(date); query += ` AND a.date=$${params.length}`; }
  query += " ORDER BY a.date DESC, a.timestamp DESC";

  const result = await pool.query(query, params);
  res.json(result.rows.map((r) => ({ id: r.id, regNo: r.reg_no, studentName: r.student_name, status: r.status, date: r.date, hour: r.hour, department: r.department, year: r.year, section: r.section, markedBy: r.marked_by, timestamp: r.timestamp })));
});

router.post("/", async (req, res) => {
  const { department, year, section, hour, date, records } = req.body;
  if (!department || !year || !section || !hour || !date || !records?.length)
    return res.status(400).json({ error: "Missing required fields" });

  const markedBy = req.session.name || "teacher";
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const r of records) {
      await client.query(
        "INSERT INTO attendance (reg_no, status, date, hour, department, year, section, marked_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
        [r.regNo, r.status, date, hour, department, year, section, markedBy]
      );
    }
    await client.query("COMMIT");
    res.status(201).json({ message: `Attendance submitted for ${records.length} students` });
  } catch (e) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: "Failed to submit attendance" });
  } finally {
    client.release();
  }
});

module.exports = router;
