const mongoose = require("mongoose");
const { VIOLATION_TYPES } = require("../config/constants");

const disciplineFlagSchema = new mongoose.Schema(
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
    violationType: {
      type: String,
      required: [true, "Violation type is required"],
      enum: {
        values: VIOLATION_TYPES,
        message: "Invalid violation type: {VALUE}",
      },
    },
    category: {
      type: String,
      enum: ["discipline", "gate"],
      default: "discipline",
    },
    reportedBy: {
      type: String,
      required: [true, "Reporter name is required"],
      trim: true,
    },
    reportedByRole: {
      type: String,
      enum: ["admin", "teacher", "security"],
      required: true,
    },
    reportedById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
      default: null,
    },
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.timestamp = ret.createdAt;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

disciplineFlagSchema.index({ createdAt: -1 });
disciplineFlagSchema.index({ date: 1, regNo: 1 });

module.exports = mongoose.model("DisciplineFlag", disciplineFlagSchema);
