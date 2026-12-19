const express = require("express");
const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const DisciplineFlag = require("../models/DisciplineFlag");
const { requireRole } = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");

const router = express.Router();

// Department-wise analytics powered by MongoDB aggregation pipelines
router.get(
  "/departments",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const [studentCounts, attendanceStats, disciplineStats] = await Promise.all([
      Student.aggregate([
        { $group: { _id: "$department", totalStudents: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Attendance.aggregate([
        {
          $group: {
            _id: "$department",
            totalRecords: { $sum: 1 },
            presentRecords: {
              $sum: { $cond: [{ $eq: ["$status", "present"] }, 1, 0] },
            },
          },
        },
      ]),
      DisciplineFlag.aggregate([
        {
          $lookup: {
            from: "students",
            localField: "student",
            foreignField: "_id",
            as: "studentDoc",
          },
        },
        { $unwind: "$studentDoc" },
        { $group: { _id: "$studentDoc.department", count: { $sum: 1 } } },
      ]),
    ]);

    const attMap = new Map(attendanceStats.map((a) => [a._id, a]));
    const discMap = new Map(disciplineStats.map((d) => [d._id, d.count]));

    const analytics = studentCounts.map((s) => {
      const dept = s._id;
      const att = attMap.get(dept);
      const pct =
        att && att.totalRecords > 0
          ? Math.round((att.presentRecords / att.totalRecords) * 1000) / 10
          : 0;
      return {
        department: dept,
        totalStudents: s.totalStudents,
        totalAttendanceRecords: att ? att.totalRecords : 0,
        attendancePercentage: pct,
        disciplineFlagCount: discMap.get(dept) || 0,
      };
    });

    res.json(analytics);
  })
);

module.exports = router;
