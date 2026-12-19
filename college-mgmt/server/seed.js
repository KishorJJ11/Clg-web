require("dotenv").config();
const bcrypt = require("bcryptjs");
const { connectDB, disconnectDB } = require("./config/db");
const User = require("./models/User");
const Student = require("./models/Student");
const Attendance = require("./models/Attendance");
const DisciplineFlag = require("./models/DisciplineFlag");

const SEED_STAFF = [
  { username: "admin", password: "admin123", role: "admin", name: "Administrator" },
  { username: "teacher1", password: "teacher123", role: "teacher", name: "Dr. Priya Sharma" },
  { username: "teacher2", password: "teacher123", role: "teacher", name: "Prof. Raj Kumar" },
  { username: "teacher3", password: "teacher123", role: "teacher", name: "Prof. Anitha Devi" },
  { username: "security1", password: "security123", role: "security", name: "Security Officer Murugan" },
  { username: "security2", password: "security123", role: "security", name: "Security Officer Rajan" },
];

const SEED_STUDENTS = [
  // CSE
  { regNo: "21CS001", name: "Arun Kumar", department: "CSE", year: "3rd Year", section: "A", email: "arun.21cs001@jce.edu", phone: "9876501001" },
  { regNo: "21CS002", name: "Priya Devi", department: "CSE", year: "3rd Year", section: "A", email: "priya.21cs002@jce.edu", phone: "9876501002" },
  { regNo: "21CS003", name: "Karthik Rajan", department: "CSE", year: "3rd Year", section: "B", email: "karthik.21cs003@jce.edu", phone: "9876501003" },
  { regNo: "21CS004", name: "Meena Selvam", department: "CSE", year: "3rd Year", section: "B", email: "meena.21cs004@jce.edu", phone: "9876501004" },
  { regNo: "21CS005", name: "Dinesh Babu", department: "CSE", year: "3rd Year", section: "A", email: "dinesh.21cs005@jce.edu", phone: "9876501005" },
  { regNo: "21CS006", name: "Kavitha Priya", department: "CSE", year: "3rd Year", section: "A", email: "kavitha.21cs006@jce.edu", phone: "9876501006" },
  { regNo: "22CS001", name: "Harish Raj", department: "CSE", year: "2nd Year", section: "A", email: "harish.22cs001@jce.edu", phone: "9876501007" },
  { regNo: "22CS002", name: "Sangeetha M", department: "CSE", year: "2nd Year", section: "A", email: "sangeetha.22cs002@jce.edu", phone: "9876501008" },
  { regNo: "23CS001", name: "Abishek Kumar", department: "CSE", year: "1st Year", section: "A", email: "abishek.23cs001@jce.edu", phone: "9876501009" },
  { regNo: "23CS002", name: "Divya R", department: "CSE", year: "1st Year", section: "A", email: "divya.23cs002@jce.edu", phone: "9876501010" },
  // ECE
  { regNo: "21EC001", name: "Vijay Anand", department: "ECE", year: "3rd Year", section: "A", email: "vijay.21ec001@jce.edu", phone: "9876502001" },
  { regNo: "21EC002", name: "Lakshmi Priya", department: "ECE", year: "3rd Year", section: "A", email: "lakshmi.21ec002@jce.edu", phone: "9876502002" },
  { regNo: "21EC003", name: "Suresh Babu", department: "ECE", year: "3rd Year", section: "B", email: "suresh.21ec003@jce.edu", phone: "9876502003" },
  { regNo: "22EC001", name: "Ranjith Kumar", department: "ECE", year: "2nd Year", section: "A", email: "ranjith.22ec001@jce.edu", phone: "9876502004" },
  { regNo: "22EC002", name: "Sneha Priya", department: "ECE", year: "2nd Year", section: "A", email: "sneha.22ec002@jce.edu", phone: "9876502005" },
  { regNo: "23EC001", name: "Kaviya M", department: "ECE", year: "1st Year", section: "A", email: "kaviya.23ec001@jce.edu", phone: "9876502006" },
  // Mechanical
  { regNo: "21ME001", name: "Rajesh Pandian", department: "Mechanical", year: "3rd Year", section: "A", email: "rajesh.21me001@jce.edu", phone: "9876503001" },
  { regNo: "21ME002", name: "Divya Menon", department: "Mechanical", year: "3rd Year", section: "A", email: "divya.21me002@jce.edu", phone: "9876503002" },
  { regNo: "21ME003", name: "Siva Kumar", department: "Mechanical", year: "3rd Year", section: "B", email: "siva.21me003@jce.edu", phone: "9876503003" },
  { regNo: "22ME001", name: "Girish M", department: "Mechanical", year: "2nd Year", section: "A", email: "girish.22me001@jce.edu", phone: "9876503004" },
  { regNo: "23ME001", name: "Hari Prasad", department: "Mechanical", year: "1st Year", section: "A", email: "hari.23me001@jce.edu", phone: "9876503005" },
  // Civil
  { regNo: "21CI001", name: "Abishek Nair", department: "Civil", year: "3rd Year", section: "A", email: "abishek.21ci001@jce.edu", phone: "9876504001" },
  { regNo: "21CI002", name: "Shalini Devi", department: "Civil", year: "3rd Year", section: "A", email: "shalini.21ci002@jce.edu", phone: "9876504002" },
  { regNo: "22CI001", name: "Jayakumar S", department: "Civil", year: "2nd Year", section: "A", email: "jayakumar.22ci001@jce.edu", phone: "9876504003" },
  { regNo: "23CI001", name: "Deepak R", department: "Civil", year: "1st Year", section: "A", email: "deepak.23ci001@jce.edu", phone: "9876504004" },
  // IT
  { regNo: "21IT001", name: "Muthu Kumar", department: "IT", year: "3rd Year", section: "A", email: "muthu.21it001@jce.edu", phone: "9876505001" },
  { regNo: "21IT002", name: "Saranya Raj", department: "IT", year: "3rd Year", section: "A", email: "saranya.21it002@jce.edu", phone: "9876505002" },
  { regNo: "21IT003", name: "Balaji S", department: "IT", year: "3rd Year", section: "B", email: "balaji.21it003@jce.edu", phone: "9876505003" },
  { regNo: "22IT001", name: "Vignesh P", department: "IT", year: "2nd Year", section: "A", email: "vignesh.22it001@jce.edu", phone: "9876505004" },
  { regNo: "23IT001", name: "Dhanush M", department: "IT", year: "1st Year", section: "A", email: "dhanush.23it001@jce.edu", phone: "9876505005" },
  // EEE
  { regNo: "21EE001", name: "Nandini K", department: "EEE", year: "3rd Year", section: "A", email: "nandini.21ee001@jce.edu", phone: "9876506001" },
  { regNo: "21EE002", name: "Sanjay V", department: "EEE", year: "3rd Year", section: "A", email: "sanjay.21ee002@jce.edu", phone: "9876506002" },
  { regNo: "22EE001", name: "Pooja R", department: "EEE", year: "2nd Year", section: "A", email: "pooja.22ee001@jce.edu", phone: "9876506003" },
  // AIDS
  { regNo: "21AD001", name: "Aarav Iyer", department: "AIDS", year: "3rd Year", section: "A", email: "aarav.21ad001@jce.edu", phone: "9876507001" },
  { regNo: "21AD002", name: "Ananya Reddy", department: "AIDS", year: "3rd Year", section: "A", email: "ananya.21ad002@jce.edu", phone: "9876507002" },
  { regNo: "22AD001", name: "Vikram Menon", department: "AIDS", year: "2nd Year", section: "A", email: "vikram.22ad001@jce.edu", phone: "9876507003" },
];

const STUDENT_LOGIN_REGS = [
  "21CS001",
  "21CS002",
  "21CS003",
  "21CS004",
  "21EC001",
  "21EC002",
  "21ME001",
  "21ME002",
  "21IT001",
  "21IT002",
  "21CI001",
  "22CS001",
  "21EE001",
  "21AD001",
];

function formatDateDaysAgo(daysAgo) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().split("T")[0];
}

async function seedDatabase({ onlyIfEmpty = false } = {}) {
  if (onlyIfEmpty) {
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) {
      return { seeded: false, message: "Database already has data; skipped auto-seed." };
    }
  }

  // Upsert staff users with bcrypt-hashed passwords
  for (const u of SEED_STAFF) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    await User.findOneAndUpdate(
      { username: u.username },
      { $setOnInsert: { username: u.username, passwordHash, role: u.role, name: u.name, regNo: null } },
      { upsert: true, new: true }
    );
  }

  // Upsert students
  for (const s of SEED_STUDENTS) {
    await Student.findOneAndUpdate({ regNo: s.regNo }, { $setOnInsert: s }, { upsert: true });
  }

  const allStudents = await Student.find();
  const studentMap = new Map(allStudents.map((s) => [s.regNo, s]));

  // Upsert student login accounts
  const studentPassHash = await bcrypt.hash("student123", 10);
  for (const regNo of STUDENT_LOGIN_REGS) {
    const stu = studentMap.get(regNo);
    if (!stu) continue;
    await User.findOneAndUpdate(
      { username: regNo },
      {
        $setOnInsert: {
          username: regNo,
          passwordHash: studentPassHash,
          role: "student",
          name: stu.name,
          regNo: stu.regNo,
        },
      },
      { upsert: true }
    );
  }

  // Seed sample attendance records only if none exist yet
  const attCount = await Attendance.countDocuments();
  if (attCount === 0) {
    const teacher = await User.findOne({ username: "teacher1" });
    const dates = [formatDateDaysAgo(0), formatDateDaysAgo(1), formatDateDaysAgo(2), formatDateDaysAgo(3)];
    const attOps = [];

    allStudents.forEach((stu, idx) => {
      dates.forEach((date, dayIdx) => {
        // Deterministic realistic mix: ~85% present
        const isAbsent = (idx + dayIdx) % 7 === 0;
        attOps.push({
          updateOne: {
            filter: { regNo: stu.regNo, date, hour: "1st Hour" },
            update: {
              $setOnInsert: {
                student: stu._id,
                regNo: stu.regNo,
                status: isAbsent ? "absent" : "present",
                date,
                hour: "1st Hour",
                department: stu.department,
                year: stu.year,
                section: stu.section,
                markedBy: teacher ? teacher.name : "Dr. Priya Sharma",
                markedById: teacher ? teacher._id : null,
              },
            },
            upsert: true,
          },
        });
      });
    });

    if (attOps.length > 0) await Attendance.bulkWrite(attOps);
  }

  // Seed sample discipline/gate flags only if none exist yet
  const flagCount = await DisciplineFlag.countDocuments();
  if (flagCount === 0) {
    const teacher = await User.findOne({ username: "teacher1" });
    const security = await User.findOne({ username: "security1" });
    const today = formatDateDaysAgo(0);
    const yesterday = formatDateDaysAgo(1);

    const sampleFlags = [
      { regNo: "21CS003", violationType: "Late Entry", category: "gate", role: "security", by: security, notes: "Arrived 20 minutes after bell", date: today },
      { regNo: "21EC001", violationType: "No Helmet", category: "gate", role: "security", by: security, notes: "Entered main gate on bike without helmet", date: today },
      { regNo: "21ME001", violationType: "Improper Dress Code", category: "discipline", role: "teacher", by: teacher, notes: "Shoes not worn during lab session", date: today },
      { regNo: "21CS001", violationType: "ID Card Missing", category: "discipline", role: "teacher", by: teacher, notes: "Forgot ID card during morning check", date: yesterday },
      { regNo: "21IT003", violationType: "No ID Card", category: "gate", role: "security", by: security, notes: "Temporary pass issued at gate", date: yesterday },
      { regNo: "21CI001", violationType: "Uniform Violation", category: "discipline", role: "teacher", by: teacher, notes: "Reminded about department uniform policy", date: yesterday },
    ];

    for (const f of sampleFlags) {
      const stu = studentMap.get(f.regNo);
      if (!stu) continue;
      await DisciplineFlag.create({
        student: stu._id,
        regNo: stu.regNo,
        violationType: f.violationType,
        category: f.category,
        reportedBy: f.by ? f.by.name : f.role === "security" ? "Security Officer Murugan" : "Dr. Priya Sharma",
        reportedByRole: f.role,
        reportedById: f.by ? f.by._id : null,
        notes: f.notes,
        date: f.date,
      });
    }
  }

  const summary = {
    seeded: true,
    users: await User.countDocuments(),
    students: await Student.countDocuments(),
    attendanceRecords: await Attendance.countDocuments(),
    disciplineFlags: await DisciplineFlag.countDocuments(),
  };

  return summary;
}

if (require.main === module) {
  connectDB()
    .then(() => seedDatabase({ onlyIfEmpty: false }))
    .then((summary) => {
      console.log("Seed completed:", summary);
      return disconnectDB();
    })
    .then(() => process.exit(0))
    .catch(async (err) => {
      console.error("Seed failed:", err);
      await disconnectDB();
      process.exit(1);
    });
}

module.exports = { seedDatabase };
