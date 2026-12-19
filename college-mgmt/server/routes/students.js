const express = require("express");
const bcrypt = require("bcryptjs");
const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const DisciplineFlag = require("../models/DisciplineFlag");
const User = require("../models/User");
const { requireAuth, requireRole } = require("../middleware/auth");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const {
  validateStudentPayload,
  normalizeRegNo,
  escapeRegex,
} = require("../middleware/validate");

const router = express.Router();

// List students with optional filters (admin, teacher, security)
router.get(
  "/",
  requireRole("admin", "teacher", "security"),
  asyncHandler(async (req, res) => {
    const { department, year, section, search, limit } = req.query;
    const filter = {};

    if (department && department !== "All") filter.department = department;
    if (year && year !== "All") filter.year = year;
    if (section && section !== "All") filter.section = section;
    if (search && typeof search === "string" && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ name: rx }, { regNo: rx }];
    }

    const maxLimit = Math.min(Math.max(parseInt(limit, 10) || 1000, 1), 1000);
    const students = await Student.find(filter).sort({ name: 1 }).limit(maxLimit);

    res.json(students.map((s) => s.toJSON()));
  })
);

// Create a new student (admin only)
router.post(
  "/",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const { errors, data, login } = validateStudentPayload(req.body);
    if (errors.length > 0) {
      throw new AppError(errors.join(". "), 400);
    }

    const { createLogin, password: loginPassword } = login;

    const existing = await Student.findOne({ regNo: data.regNo });
    if (existing) {
      throw new AppError(`Register number ${data.regNo} already exists`, 409);
    }

    const student = await Student.create(data);

    if (createLogin) {
      const passwordHash = await bcrypt.hash(loginPassword, 10);
      await User.findOneAndUpdate(
        { username: data.regNo },
        {
          username: data.regNo,
          passwordHash,
          role: "student",
          name: data.name,
          regNo: data.regNo,
        },
        { upsert: true, new: true }
      );
    }

    res.status(201).json(student.toJSON());
  })
);

// Get student profile with attendance & discipline history
router.get(
  "/:regNo",
  requireAuth,
  asyncHandler(async (req, res) => {
    const regNo = normalizeRegNo(req.params.regNo);
    if (!regNo) {
      throw new AppError("Register number is required", 400);
    }

    // Students may only view their own profile
    if (req.session.role === "student" && req.session.regNo !== regNo) {
      throw new AppError("You can only view your own student profile", 403);
    }

    const student = await Student.findOne({ regNo });
    if (!student) {
      throw new AppError("Student not found", 404);
    }

    const [attendance, discipline] = await Promise.all([
      Attendance.find({ regNo }).sort({ date: -1, createdAt: -1 }),
      DisciplineFlag.find({ regNo }).sort({ createdAt: -1 }),
    ]);

    const presentCount = attendance.filter((r) => r.status === "present").length;
    const attendancePercentage =
      attendance.length > 0 ? Math.round((presentCount / attendance.length) * 1000) / 10 : 0;

    const today = new Date().toISOString().split("T")[0];
    const todayFlags = discipline.filter((f) => f.date === today);

    const studentJson = student.toJSON();
    const toFlag = (f) => ({
      ...f.toJSON(),
      studentName: studentJson.name,
    });
    const toAtt = (a) => ({
      ...a.toJSON(),
      studentName: studentJson.name,
    });

    res.json({
      student: studentJson,
      attendancePercentage,
      attendanceRecords: attendance.map(toAtt),
      disciplineFlags: discipline.map(toFlag),
      todayFlags: todayFlags.map(toFlag),
    });
  })
);

// Update student details (admin only)
router.put(
  "/:regNo",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const regNo = normalizeRegNo(req.params.regNo);
    const { errors, data } = validateStudentPayload(req.body, { isUpdate: true });
    if (errors.length > 0) {
      throw new AppError(errors.join(". "), 400);
    }

    const updated = await Student.findOneAndUpdate(
      { regNo },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!updated) {
      throw new AppError("Student not found", 404);
    }

    // Keep linked student user account name in sync
    await User.updateOne({ regNo, role: "student" }, { $set: { name: data.name } });

    res.json(updated.toJSON());
  })
);

// Delete student and cascade related records (admin only)
router.delete(
  "/:regNo",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const regNo = normalizeRegNo(req.params.regNo);
    const student = await Student.findOne({ regNo });
    if (!student) {
      throw new AppError("Student not found", 404);
    }

    await Promise.all([
      Attendance.deleteMany({ regNo }),
      DisciplineFlag.deleteMany({ regNo }),
      User.deleteMany({ regNo, role: "student" }),
      Student.deleteOne({ _id: student._id }),
    ]);

    res.json({ message: `Student ${regNo} deleted successfully` });
  })
);

module.exports = router;
