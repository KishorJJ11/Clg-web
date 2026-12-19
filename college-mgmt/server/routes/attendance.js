const express = require("express");
const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const { requireRole } = require("../middleware/auth");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const {
  validateAttendancePayload,
  isValidDateString,
  normalizeRegNo,
  sanitizeCsvCell,
} = require("../middleware/validate");

const router = express.Router();

// Daily attendance summary
router.get(
  "/summary",
  requireRole("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const date = req.query.date || new Date().toISOString().split("T")[0];
    if (!isValidDateString(date)) {
      throw new AppError("Invalid date format. Use YYYY-MM-DD.", 400);
    }

    const [records, totalStudents] = await Promise.all([
      Attendance.find({ date }),
      Student.countDocuments(),
    ]);

    const uniqueStudents = new Set(records.map((r) => r.regNo));
    const presentSet = new Set(records.filter((r) => r.status === "present").map((r) => r.regNo));
    const presentCount = presentSet.size;
    const absentCount = uniqueStudents.size - presentCount;
    const percentage =
      uniqueStudents.size > 0 ? Math.round((presentCount / uniqueStudents.size) * 1000) / 10 : 0;

    res.json({ date, totalStudents, presentCount, absentCount, percentage });
  })
);

// Export filtered attendance CSV (formula-injection safe)
router.get(
  "/export",
  requireRole("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const { department, year, section, date, startDate, endDate } = req.query;
    const filter = {};
    if (department && department !== "All") filter.department = department;
    if (year && year !== "All") filter.year = year;
    if (section && section !== "All") filter.section = section;
    if (date) {
      if (!isValidDateString(date)) throw new AppError("Invalid date format", 400);
      filter.date = date;
    } else if (startDate || endDate) {
      filter.date = {};
      if (startDate) {
        if (!isValidDateString(startDate)) throw new AppError("Invalid startDate format", 400);
        filter.date.$gte = startDate;
      }
      if (endDate) {
        if (!isValidDateString(endDate)) throw new AppError("Invalid endDate format", 400);
        filter.date.$lte = endDate;
      }
    }

    const records = await Attendance.find(filter)
      .populate("student", "name")
      .sort({ date: -1, regNo: 1 });

    const header = "Register No,Name,Department,Year,Section,Date,Hour,Status,Marked By,Timestamp";
    const rows = records.map((r) =>
      [
        r.regNo,
        r.student?.name || "",
        r.department,
        r.year,
        r.section,
        r.date,
        r.hour,
        r.status,
        r.markedBy,
        new Date(r.updatedAt || r.createdAt).toISOString(),
      ]
        .map(sanitizeCsvCell)
        .join(",")
    );

    const csv = [header, ...rows].join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="attendance_export.csv"');
    res.send(csv);
  })
);

// Query attendance records with filters
router.get(
  "/",
  requireRole("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const { regNo, department, year, section, date, limit } = req.query;
    const filter = {};

    if (regNo) filter.regNo = normalizeRegNo(regNo);
    if (department && department !== "All") filter.department = department;
    if (year && year !== "All") filter.year = year;
    if (section && section !== "All") filter.section = section;
    if (date) {
      if (!isValidDateString(date)) throw new AppError("Invalid date format", 400);
      filter.date = date;
    }

    const maxLimit = Math.min(Math.max(parseInt(limit, 10) || 500, 1), 1000);
    const records = await Attendance.find(filter)
      .populate("student", "name")
      .sort({ date: -1, createdAt: -1 })
      .limit(maxLimit);

    res.json(
      records.map((r) => ({
        ...r.toJSON(),
        studentName: r.student?.name || "Unknown",
      }))
    );
  })
);

// Submit or update class attendance (upserts to prevent duplicate entries for same student/date/hour)
router.post(
  "/",
  requireRole("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const { errors, data } = validateAttendancePayload(req.body);
    if (errors.length > 0) {
      throw new AppError(errors.join(". "), 400);
    }

    const regNos = [...new Set(data.records.map((r) => r.regNo))];
    const students = await Student.find({ regNo: { $in: regNos } });
    const studentMap = new Map(students.map((s) => [s.regNo, s]));

    const missing = regNos.filter((r) => !studentMap.has(r));
    if (missing.length > 0) {
      throw new AppError(`Unknown student register number(s): ${missing.join(", ")}`, 400);
    }

    const markedBy = req.session.name || "Teacher";
    const markedById = req.session.userId || null;

    const ops = data.records.map((r) => ({
      updateOne: {
        filter: { regNo: r.regNo, date: data.date, hour: data.hour },
        update: {
          $set: {
            student: studentMap.get(r.regNo)._id,
            status: r.status,
            department: data.department,
            year: data.year,
            section: data.section,
            markedBy,
            markedById,
          },
        },
        upsert: true,
      },
    }));

    const result = await Attendance.bulkWrite(ops);
    const totalAffected = (result.upsertedCount || 0) + (result.modifiedCount || 0);

    res.status(201).json({
      message: `Attendance saved for ${regNos.length} students`,
      upserted: result.upsertedCount || 0,
      updated: result.modifiedCount || 0,
      total: totalAffected,
    });
  })
);

module.exports = router;
