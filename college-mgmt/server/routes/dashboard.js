const express = require("express");
const { pool } = require("../db");

const router = express.Router();

router.get("/", async (req, res) => {
  const today = new Date().toISOString().split("T")[0];

  const [stuResult, attResult, allFlags, allFlagsJoined] = await Promise.all([
    pool.query("SELECT COUNT(*) AS count FROM students"),
    pool.query("SELECT * FROM attendance WHERE date=$1", [today]),
    pool.query("SELECT COUNT(*) AS count FROM discipline"),
    pool.query("SELECT d.*, s.name as student_name FROM discipline d LEFT JOIN students s ON d.reg_no=s.reg_no ORDER BY d.timestamp DESC LIMIT 5"),
  ]);

  const todayAtt = attResult.rows;
  const uniqueStudents = new Set(todayAtt.map((r) => r.reg_no));
  const presentSet = new Set(todayAtt.filter((r) => r.status === "present").map((r) => r.reg_no));
  const presentCount = presentSet.size;
  const absentCount = uniqueStudents.size - presentCount;
  const pct = uniqueStudents.size > 0 ? Math.round((presentCount / uniqueStudents.size) * 1000) / 10 : 0;

  const todayFlagsCount = allFlagsJoined.rows.filter((r) => new Date(r.timestamp).toISOString().split("T")[0] === today).length;

  const recentFlags = allFlagsJoined.rows.map((r) => ({ id: r.id, regNo: r.reg_no, studentName: r.student_name, violationType: r.violation_type, reportedBy: r.reported_by, reportedByRole: r.reported_by_role, notes: r.notes, timestamp: r.timestamp }));

  res.json({ totalStudents: parseInt(stuResult.rows[0].count), todayAttendancePercentage: pct, todayPresentCount: presentCount, todayAbsentCount: absentCount, totalDisciplineFlags: parseInt(allFlags.rows[0].count), todayDisciplineFlags: todayFlagsCount, recentFlags });
});

module.exports = router;
