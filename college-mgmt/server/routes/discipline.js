const express = require("express");
const Student = require("../models/Student");
const DisciplineFlag = require("../models/DisciplineFlag");
const { requireRole } = require("../middleware/auth");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const {
  validateDisciplinePayload,
  isValidDateString,
  normalizeRegNo,
} = require("../middleware/validate");

const router = express.Router();

router.get(
  "/count",
  requireRole("admin", "teacher", "security"),
  asyncHandler(async (req, res) => {
    const { date } = req.query;
    const filter = {};
    if (date) {
      if (!isValidDateString(date)) throw new AppError("Invalid date format", 400);
      filter.date = date;
    }
    const count = await DisciplineFlag.countDocuments(filter);
    res.json({ count });
  })
);

router.get(
  "/",
  requireRole("admin", "teacher", "security"),
  asyncHandler(async (req, res) => {
    const { regNo, date, reportedBy, category, limit } = req.query;
    const filter = {};
    if (regNo) filter.regNo = normalizeRegNo(regNo);
    if (reportedBy) filter.reportedBy = reportedBy;
    if (category && ["discipline", "gate"].includes(category)) filter.category = category;
    if (date) {
      if (!isValidDateString(date)) throw new AppError("Invalid date format", 400);
      filter.date = date;
    }

    const maxLimit = Math.min(Math.max(parseInt(limit, 10) || 200, 1), 1000);
    const flags = await DisciplineFlag.find(filter)
      .populate("student", "name department year section")
      .sort({ createdAt: -1 })
      .limit(maxLimit);

    res.json(
      flags.map((f) => ({
        ...f.toJSON(),
        studentName: f.student?.name || "Unknown",
        department: f.student?.department || null,
      }))
    );
  })
);

router.post(
  "/",
  requireRole("admin", "teacher", "security"),
  asyncHandler(async (req, res) => {
    const { errors, data } = validateDisciplinePayload(req.body);
    if (errors.length > 0) {
      throw new AppError(errors.join(". "), 400);
    }

    const student = await Student.findOne({ regNo: data.regNo });
    if (!student) {
      throw new AppError("Student not found", 404);
    }

    const today = new Date().toISOString().split("T")[0];
    const flag = await DisciplineFlag.create({
      student: student._id,
      regNo: student.regNo,
      violationType: data.violationType,
      category: req.session.role === "security" ? "gate" : data.category,
      reportedBy: req.session.name || "Staff",
      reportedByRole: req.session.role,
      reportedById: req.session.userId || null,
      notes: data.notes,
      date: today,
    });

    res.status(201).json({
      ...flag.toJSON(),
      studentName: student.name,
    });
  })
);

module.exports = router;
