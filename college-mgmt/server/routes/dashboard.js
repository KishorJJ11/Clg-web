const express = require("express");
const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const DisciplineFlag = require("../models/DisciplineFlag");
const { requireRole } = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");

const router = express.Router();

router.get(
  "/",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const today = new Date().toISOString().split("T")[0];

    const [totalStudents, todayAttendance, totalDisciplineFlags, todayDisciplineFlags, recentFlags] =
      await Promise.all([
        Student.countDocuments(),
        Attendance.find({ date: today }).select("regNo status department"),
        DisciplineFlag.countDocuments(),
        DisciplineFlag.countDocuments({ date: today }),
        DisciplineFlag.find()
          .populate("student", "name")
          .sort({ createdAt: -1 })
          .limit(5),
      ]);

    const uniqueStudents = new Set(todayAttendance.map((r) => r.regNo));
    const presentSet = new Set(
      todayAttendance.filter((r) => r.status === "present").map((r) => r.regNo)
    );
    const presentCount = presentSet.size;
    const absentCount = uniqueStudents.size - presentCount;
    const todayAttendancePercentage =
      uniqueStudents.size > 0
        ? Math.round((presentCount / uniqueStudents.size) * 1000) / 10
        : 0;

    res.json({
      date: today,
      totalStudents,
      todayAttendancePercentage,
      todayPresentCount: presentCount,
      todayAbsentCount: absentCount,
      todayRecordedCount: uniqueStudents.size,
      totalDisciplineFlags,
      todayDisciplineFlags,
      recentFlags: recentFlags.map((f) => ({
        ...f.toJSON(),
        studentName: f.student?.name || "Unknown",
      })),
    });
  })
);

module.exports = router;
