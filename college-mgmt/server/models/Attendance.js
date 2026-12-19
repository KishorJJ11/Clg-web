const mongoose = require("mongoose");
const { ATTENDANCE_STATUSES, DEPARTMENTS, YEARS, SECTIONS, HOURS } = require("../config/constants");

const attendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    regNo: {
      type: String,
      required: [true, "Register number is required"],
      trim: true,
      uppercase: true,
      index: true,
    },
    status: {
      type: String,
      required: [true, "Attendance status is required"],
      enum: {
        values: ATTENDANCE_STATUSES,
        message: "Status must be 'present' or 'absent'",
      },
    },
    date: {
      type: String,
      required: [true, "Date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
      index: true,
    },
    hour: {
      type: String,
      required: [true, "Hour is required"],
      enum: {
        values: HOURS,
        message: "Invalid hour: {VALUE}",
      },
    },
    department: {
      type: String,
      required: true,
      enum: DEPARTMENTS,
    },
    year: {
      type: String,
      required: true,
      enum: YEARS,
    },
    section: {
      type: String,
      required: true,
      enum: SECTIONS,
    },
    markedBy: {
      type: String,
      required: true,
      trim: true,
    },
    markedById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.timestamp = ret.updatedAt || ret.createdAt;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent duplicate attendance entries for the same student, date, and hour
attendanceSchema.index({ regNo: 1, date: 1, hour: 1 }, { unique: true });
attendanceSchema.index({ date: 1, department: 1, year: 1, section: 1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
