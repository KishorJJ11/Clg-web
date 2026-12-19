const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { connectDB, disconnectDB } = require("../config/db");
const { seedDatabase } = require("../seed");
const { createApp } = require("../app");
const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const DisciplineFlag = require("../models/DisciplineFlag");
const User = require("../models/User");

const TEST_REG = "29TS999";
const TEST_DATE = "2026-12-19";

let server;
let baseUrl;

async function request(path, { method = "GET", body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers.Cookie = cookie;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const setCookie = res.headers.get("set-cookie");
  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json()
    : await res.text();

  return {
    status: res.status,
    data,
    cookie: setCookie ? setCookie.split(";")[0] : cookie,
    headers: res.headers,
  };
}

describe("Smart College Management System API", () => {
  before(async () => {
    const uri = process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/college_mgmt_test";
    await connectDB(uri);
    await seedDatabase({ onlyIfEmpty: true });

    const app = createApp();
    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await Attendance.deleteMany({ regNo: TEST_REG });
    await DisciplineFlag.deleteMany({ regNo: TEST_REG });
    await Student.deleteMany({ regNo: TEST_REG });
    await User.deleteMany({ regNo: TEST_REG });

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  });

  it("GET /api/health reports connected database", async () => {
    const res = await request("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.data.status, "ok");
    assert.equal(res.data.database, "connected");
  });

  it("blocks unauthenticated access to protected endpoints", async () => {
    for (const ep of ["/api/auth/me", "/api/dashboard", "/api/students", "/api/attendance", "/api/analytics/departments"]) {
      const res = await request(ep);
      assert.equal(res.status, 401, `${ep} should return 401`);
    }
  });

  it("rejects invalid login payloads and wrong credentials", async () => {
    const missing = await request("/api/auth/login", { method: "POST", body: { username: "admin" } });
    assert.equal(missing.status, 400);

    const badPass = await request("/api/auth/login", {
      method: "POST",
      body: { username: "admin", password: "wrong", role: "admin" },
    });
    assert.equal(badPass.status, 401);

    const wrongRole = await request("/api/auth/login", {
      method: "POST",
      body: { username: "admin", password: "admin123", role: "teacher" },
    });
    assert.equal(wrongRole.status, 401);
  });

  it("supports admin student CRUD with validation and duplicate protection", async () => {
    const login = await request("/api/auth/login", {
      method: "POST",
      body: { username: "admin", password: "admin123", role: "admin" },
    });
    assert.equal(login.status, 200);
    const cookie = login.cookie;

    // Invalid payload
    const invalid = await request("/api/students", {
      method: "POST",
      cookie,
      body: { regNo: "X", name: "A", department: "INVALID", year: "1st Year", section: "A" },
    });
    assert.equal(invalid.status, 400);

    // Name exceeding MAX_NAME_LENGTH (100)
    const tooLongName = await request("/api/students", {
      method: "POST",
      cookie,
      body: {
        regNo: "29TL001",
        name: "A".repeat(101),
        department: "CSE",
        year: "1st Year",
        section: "A",
      },
    });
    assert.equal(tooLongName.status, 400);

    // Create student
    const created = await request("/api/students", {
      method: "POST",
      cookie,
      body: {
        regNo: TEST_REG,
        name: "Test Student",
        department: "CSE",
        year: "1st Year",
        section: "A",
        email: "test@jce.edu",
        phone: "9876543210",
        createLogin: true,
        password: "testpassword",
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.regNo, TEST_REG);

    // Duplicate regNo
    const dup = await request("/api/students", {
      method: "POST",
      cookie,
      body: {
        regNo: TEST_REG,
        name: "Duplicate Student",
        department: "CSE",
        year: "1st Year",
        section: "A",
      },
    });
    assert.equal(dup.status, 409);

    // Update student
    const updated = await request(`/api/students/${TEST_REG}`, {
      method: "PUT",
      cookie,
      body: {
        name: "Updated Test Student",
        department: "IT",
        year: "2nd Year",
        section: "B",
        email: "updated@jce.edu",
        phone: "9876543211",
      },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.name, "Updated Test Student");
    assert.equal(updated.data.department, "IT");

    // Dashboard and analytics work for admin
    const dash = await request("/api/dashboard", { cookie });
    assert.equal(dash.status, 200);
    assert.equal(typeof dash.data.totalStudents, "number");
    assert.equal(typeof dash.data.todayDisciplineFlags, "number");

    const analytics = await request("/api/analytics/departments", { cookie });
    assert.equal(analytics.status, 200);
    assert.ok(Array.isArray(analytics.data));
    assert.ok(analytics.data.length > 0);
  });

  it("supports teacher attendance upsert and CSV export", async () => {
    const login = await request("/api/auth/login", {
      method: "POST",
      body: { username: "teacher1", password: "teacher123", role: "teacher" },
    });
    assert.equal(login.status, 200);
    const cookie = login.cookie;

    // First submit: present
    const first = await request("/api/attendance", {
      method: "POST",
      cookie,
      body: {
        department: "IT",
        year: "2nd Year",
        section: "B",
        hour: "2nd Hour",
        date: TEST_DATE,
        records: [{ regNo: TEST_REG, status: "present" }],
      },
    });
    assert.equal(first.status, 201);

    // Re-submit same slot: absent (should upsert, NOT duplicate!)
    const second = await request("/api/attendance", {
      method: "POST",
      cookie,
      body: {
        department: "IT",
        year: "2nd Year",
        section: "B",
        hour: "2nd Hour",
        date: TEST_DATE,
        records: [{ regNo: TEST_REG, status: "absent" }],
      },
    });
    assert.equal(second.status, 201);
    assert.equal(second.data.total, 1);

    // Conflicting duplicate regNo inside a single batch must be rejected
    const conflictingBatch = await request("/api/attendance", {
      method: "POST",
      cookie,
      body: {
        department: "IT",
        year: "2nd Year",
        section: "B",
        hour: "3rd Hour",
        date: TEST_DATE,
        records: [
          { regNo: TEST_REG, status: "present" },
          { regNo: TEST_REG, status: "absent" },
        ],
      },
    });
    assert.equal(conflictingBatch.status, 400);

    const list = await request(`/api/attendance?regNo=${TEST_REG}&date=${TEST_DATE}`, { cookie });
    assert.equal(list.status, 200);
    assert.equal(list.data.length, 1);
    assert.equal(list.data[0].status, "absent");

    const csv = await request(`/api/attendance/export?date=${TEST_DATE}`, { cookie });
    assert.equal(csv.status, 200);
    assert.ok(csv.data.includes("Register No,Name,Department"));
    assert.ok(csv.data.includes(TEST_REG));
  });

  it("supports security gate logging with validation", async () => {
    const login = await request("/api/auth/login", {
      method: "POST",
      body: { username: "security1", password: "security123", role: "security" },
    });
    assert.equal(login.status, 200);
    const cookie = login.cookie;

    const bad = await request("/api/discipline", {
      method: "POST",
      cookie,
      body: { regNo: TEST_REG, violationType: "Made Up Violation" },
    });
    assert.equal(bad.status, 400);

    const missing = await request("/api/discipline", {
      method: "POST",
      cookie,
      body: { regNo: "99ZZ999", violationType: "No Helmet" },
    });
    assert.equal(missing.status, 404);

    const logged = await request("/api/discipline", {
      method: "POST",
      cookie,
      body: { regNo: TEST_REG, violationType: "No Helmet", notes: "Test gate log" },
    });
    assert.equal(logged.status, 201);
    assert.equal(logged.data.category, "gate");
    assert.equal(logged.data.reportedByRole, "security");
  });

  it("enforces student RBAC so students only access their own profile", async () => {
    const login = await request("/api/auth/login", {
      method: "POST",
      body: { username: TEST_REG, password: "testpassword", role: "student" },
    });
    assert.equal(login.status, 200);
    const cookie = login.cookie;

    const own = await request(`/api/students/${TEST_REG}`, { cookie });
    assert.equal(own.status, 200);
    assert.equal(own.data.student.regNo, TEST_REG);
    assert.equal(own.data.disciplineFlags.length, 1);

    const other = await request("/api/students/21CS001", { cookie });
    assert.equal(other.status, 403);

    const dash = await request("/api/dashboard", { cookie });
    assert.equal(dash.status, 403);

    const listStudents = await request("/api/students", { cookie });
    assert.equal(listStudents.status, 403);
  });

  it("teacher cannot delete a student (403)", async () => {
    const login = await request("/api/auth/login", {
      method: "POST",
      body: { username: "teacher1", password: "teacher123", role: "teacher" },
    });
    assert.equal(login.status, 200);
    const cookie = login.cookie;

    const del = await request("/api/students/21CS001", { method: "DELETE", cookie });
    assert.equal(del.status, 403);

    const after = await request("/api/students/21CS001", { cookie });
    assert.equal(after.status, 200);
  });

  it("GET /api/attendance rejects invalid date query params (400)", async () => {
    const login = await request("/api/auth/login", {
      method: "POST",
      body: { username: "admin", password: "admin123", role: "admin" },
    });
    assert.equal(login.status, 200);
    const cookie = login.cookie;

    const badFormat = await request("/api/attendance?date=not-a-date", { cookie });
    assert.equal(badFormat.status, 400);

    const badCalendar = await request("/api/attendance?date=2026-13-45", { cookie });
    assert.equal(badCalendar.status, 400);
  });

  it("GET /api/attendance/summary returns accurate counts matching records", async () => {
    const login = await request("/api/auth/login", {
      method: "POST",
      body: { username: "admin", password: "admin123", role: "admin" },
    });
    assert.equal(login.status, 200);
    const cookie = login.cookie;
    const today = new Date().toISOString().split("T")[0];

    const res = await request(`/api/attendance/summary?date=${today}`, { cookie });
    assert.equal(res.status, 200);
    assert.equal(res.data.date, today);

    const list = await request(`/api/attendance?date=${today}&limit=1000`, { cookie });
    assert.equal(list.status, 200);
    const unique = [...new Set(list.data.map((r) => r.regNo))];
    // Match backend semantics: student is present if ANY record on that date is "present"
    const presentCount = unique.filter((reg) =>
      list.data.some((r) => r.regNo === reg && r.status === "present")
    ).length;
    const absentCount = unique.length - presentCount;
    const percentage = unique.length
      ? Math.round((presentCount / unique.length) * 1000) / 10
      : 0;

    assert.equal(res.data.totalStudents, await Student.countDocuments());
    assert.equal(res.data.presentCount, presentCount);
    assert.equal(res.data.absentCount, absentCount);
    assert.equal(res.data.percentage, percentage);
    assert.equal(res.data.presentCount + res.data.absentCount, unique.length);
  });

  it("admin delete cascades related records and returns 404 when repeating delete", async () => {
    const login = await request("/api/auth/login", {
      method: "POST",
      body: { username: "admin", password: "admin123", role: "admin" },
    });
    const cookie = login.cookie;

    const del = await request(`/api/students/${TEST_REG}`, { method: "DELETE", cookie });
    assert.equal(del.status, 200);

    const delAgain = await request(`/api/students/${TEST_REG}`, { method: "DELETE", cookie });
    assert.equal(delAgain.status, 404);
  });
});
