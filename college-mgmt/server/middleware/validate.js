const {
  DEPARTMENTS,
  YEARS,
  SECTIONS,
  HOURS,
  ATTENDANCE_STATUSES,
  VIOLATION_TYPES,
  ROLES,
} = require("../config/constants");

const REG_NO_REGEX = /^[A-Z0-9]{4,20}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s]{7,15}$/;
const MAX_NAME_LENGTH = 100;

function isValidDateString(dateStr) {
  if (!DATE_REGEX.test(dateStr)) return false;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(dateStr);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeRegNo(value) {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

function validateStudentPayload(body, { isUpdate = false } = {}) {
  const errors = [];
  const regNo = normalizeRegNo(body.regNo);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const department = typeof body.department === "string" ? body.department.trim() : "";
  const year = typeof body.year === "string" ? body.year.trim() : "";
  const section = typeof body.section === "string" ? body.section.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";

  if (!isUpdate) {
    if (!regNo) errors.push("Register number is required");
    else if (!REG_NO_REGEX.test(regNo)) {
      errors.push("Register number must be 4-20 alphanumeric characters");
    }
  }

  if (!name || name.length < 2) errors.push("Name must be at least 2 characters");
  else if (name.length > MAX_NAME_LENGTH) {
    errors.push(`Name cannot exceed ${MAX_NAME_LENGTH} characters`);
  }
  if (!DEPARTMENTS.includes(department)) errors.push("Please select a valid department");
  if (!YEARS.includes(year)) errors.push("Please select a valid year");
  if (!SECTIONS.includes(section)) errors.push("Please select a valid section");
  if (email && !EMAIL_REGEX.test(email)) errors.push("Please provide a valid email address");
  if (phone && !PHONE_REGEX.test(phone)) errors.push("Please provide a valid phone number");

  const createLogin = !isUpdate && body.createLogin === true;
  const password = typeof body.password === "string" ? body.password : "";
  if (createLogin && password.length < 6) {
    errors.push("Student login password must be at least 6 characters");
  }

  return {
    errors,
    data: {
      ...(isUpdate ? {} : { regNo }),
      name,
      department,
      year,
      section,
      email: email || null,
      phone: phone || null,
    },
    ...(isUpdate ? {} : { login: { createLogin, password } }),
  };
}

function validateAttendancePayload(body) {
  const errors = [];
  const department = typeof body.department === "string" ? body.department.trim() : "";
  const year = typeof body.year === "string" ? body.year.trim() : "";
  const section = typeof body.section === "string" ? body.section.trim() : "";
  const hour = typeof body.hour === "string" ? body.hour.trim() : "";
  const date = typeof body.date === "string" ? body.date.trim() : "";
  const records = Array.isArray(body.records) ? body.records : [];

  if (!DEPARTMENTS.includes(department)) errors.push("Valid department is required");
  if (!YEARS.includes(year)) errors.push("Valid year is required");
  if (!SECTIONS.includes(section)) errors.push("Valid section is required");
  if (!HOURS.includes(hour)) errors.push("Valid hour is required");
  if (!isValidDateString(date)) errors.push("Valid date (YYYY-MM-DD) is required");
  if (records.length === 0) errors.push("At least one student attendance record is required");

  const normalizedRecords = [];
  const seenStatuses = new Map();
  for (const rec of records) {
    const regNo = normalizeRegNo(rec?.regNo);
    const status = typeof rec?.status === "string" ? rec.status.trim().toLowerCase() : "";
    if (!regNo || !REG_NO_REGEX.test(regNo)) {
      errors.push(`Invalid register number in attendance records: ${rec?.regNo || "(empty)"}`);
      break;
    }
    if (!ATTENDANCE_STATUSES.includes(status)) {
      errors.push(`Invalid status '${rec?.status}' for ${regNo}. Must be 'present' or 'absent'`);
      break;
    }
    if (seenStatuses.has(regNo)) {
      if (seenStatuses.get(regNo) !== status) {
        errors.push(`Conflicting attendance statuses for ${regNo} in the same submission`);
        break;
      }
      continue;
    }
    seenStatuses.set(regNo, status);
    normalizedRecords.push({ regNo, status });
  }

  return {
    errors,
    data: { department, year, section, hour, date, records: normalizedRecords },
  };
}

function validateDisciplinePayload(body) {
  const errors = [];
  const regNo = normalizeRegNo(body.regNo);
  const violationType = typeof body.violationType === "string" ? body.violationType.trim() : "";
  const notes = typeof body.notes === "string" ? body.notes.trim() : "";
  const category = body.category === "gate" ? "gate" : "discipline";

  if (!regNo || !REG_NO_REGEX.test(regNo)) {
    errors.push("Valid register number is required");
  }
  if (!VIOLATION_TYPES.includes(violationType)) {
    errors.push("Please select a valid violation type");
  }
  if (notes.length > 500) {
    errors.push("Notes cannot exceed 500 characters");
  }

  return {
    errors,
    data: { regNo, violationType, category, notes: notes || null },
  };
}

function sanitizeCsvCell(value) {
  const str = String(value ?? "");
  const escaped = str.replace(/"/g, '""');
  // Prevent CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@\t\r]/.test(escaped) ? `'${escaped}` : escaped;
  return `"${safe}"`;
}

module.exports = {
  ROLES,
  REG_NO_REGEX,
  isValidDateString,
  escapeRegex,
  normalizeRegNo,
  validateStudentPayload,
  validateAttendancePayload,
  validateDisciplinePayload,
  sanitizeCsvCell,
};
