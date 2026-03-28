const express = require("express");
const { pool } = require("../db");

const router = express.Router();

router.get("/departments", async (req, res) => {
  const [stuResult, attResult, discResult] = await Promise.all([
    pool.query("SELECT * FROM students"),
    pool.query("SELECT * FROM attendance"),
    pool.query("SELECT * FROM discipline"),
  ]);

  const students = stuResult.rows;
  const departments = [...new Set(students.map((s) => s.department))].sort();

  const analytics = departments.map((dept) => {
    const deptStudents = students.filter((s) => s.department === dept);
    const deptRegs = new Set(deptStudents.map((s) => s.reg_no));
    const deptAtt = attResult.rows.filter((a) => deptRegs.has(a.reg_no));
    const presentCount = deptAtt.filter((a) => a.status === "present").length;
    const pct = deptAtt.length > 0 ? Math.round((presentCount / deptAtt.length) * 1000) / 10 : 0;
    const deptDisc = discResult.rows.filter((d) => deptRegs.has(d.reg_no));
    return { department: dept, totalStudents: deptStudents.length, attendancePercentage: pct, disciplineFlagCount: deptDisc.length };
  });

  res.json(analytics);
});

module.exports = router;
