export const MOCK_USERS = [
  { username: "admin", password: "admin123", role: "admin", name: "Admin User" },
  { username: "teacher1", password: "teacher123", role: "teacher", name: "Dr. Sathish Kumar", department: "CSE" },
  { username: "security1", password: "security123", role: "security", name: "Ramesh Kannan" },
  { username: "21CS001", password: "student123", role: "student", name: "Kishor J J", regNo: "21CS001", department: "CSE", year: "4th Year", section: "A" },
];

export const MOCK_STUDENTS = [
  { regNo: "21CS001", name: "Kishor J J", department: "CSE", year: "4th Year", section: "A", email: "kishor@example.com", phone: "9876543210" },
  { regNo: "21CS002", name: "Arun Kumar", department: "CSE", year: "4th Year", section: "A", email: "arun@example.com", phone: "9876543211" },
  { regNo: "21EC010", name: "Divya Bharathi", department: "ECE", year: "3rd Year", section: "B", email: "divya@example.com", phone: "9876543212" },
  { regNo: "21ME045", name: "Prakash Raj", department: "Mechanical", year: "2nd Year", section: "C", email: "prakash@example.com", phone: "9876543213" },
  { regNo: "21IT005", name: "Sneha Reddy", department: "IT", year: "1st Year", section: "A", email: "sneha@example.com", phone: "9876543214" },
  { regNo: "21AD012", name: "Manoj Swamy", department: "AIDS", year: "4th Year", section: "D", email: "manoj@example.com", phone: "9876543215" },
];

export const MOCK_ATTENDANCE = [
  { id: 1, regNo: "21CS001", status: "present", date: new Date().toISOString().split("T")[0] },
  { id: 2, regNo: "21CS002", status: "absent", date: new Date().toISOString().split("T")[0] },
  { id: 3, regNo: "21EC010", status: "present", date: new Date().toISOString().split("T")[0] },
];

export const MOCK_DISCIPLINE = [
  { id: 1, regNo: "21CS001", studentName: "Kishor J J", violationType: "Dress Code", reportedBy: "Dr. Sathish Kumar", timestamp: new Date(Date.now() - 3600000).toISOString() },
  { id: 2, regNo: "21ME045", studentName: "Prakash Raj", violationType: "Late Entry", reportedBy: "Security Team", timestamp: new Date(Date.now() - 7200000).toISOString() },
];

export const MOCK_GATE_ENTRIES = [
  { id: 1, regNo: "21CS001", type: "entry", timestamp: new Date(Date.now() - 14400000).toISOString() },
  { id: 2, regNo: "21CS002", type: "exit", timestamp: new Date(Date.now() - 12000000).toISOString() },
];
