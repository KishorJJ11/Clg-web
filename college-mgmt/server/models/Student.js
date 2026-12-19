const mongoose = require("mongoose");
const { DEPARTMENTS, YEARS, SECTIONS } = require("../config/constants");

const studentSchema = new mongoose.Schema(
  {
    regNo: {
      type: String,
      required: [true, "Register number is required"],
      unique: true,
      trim: true,
      uppercase: true,
      match: [/^[A-Z0-9]{4,20}$/, "Register number must be 4-20 alphanumeric characters"],
    },
    name: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      enum: {
        values: DEPARTMENTS,
        message: "Invalid department: {VALUE}",
      },
    },
    year: {
      type: String,
      required: [true, "Year is required"],
      enum: {
        values: YEARS,
        message: "Invalid year: {VALUE}",
      },
    },
    section: {
      type: String,
      required: [true, "Section is required"],
      enum: {
        values: SECTIONS,
        message: "Invalid section: {VALUE}",
      },
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
      validate: {
        validator: (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
        message: "Please provide a valid email address",
      },
    },
    phone: {
      type: String,
      trim: true,
      default: null,
      validate: {
        validator: (v) => !v || /^[0-9+\-\s]{7,15}$/.test(v),
        message: "Please provide a valid phone number",
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

studentSchema.index({ department: 1, year: 1, section: 1 });
studentSchema.index({ name: 1 });

module.exports = mongoose.model("Student", studentSchema);
