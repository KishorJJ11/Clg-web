const sqlite3 = require("sqlite3").verbose();

// Create an in-memory database for demo purposes
const db = new sqlite3.Database(":memory:");

// Helper to convert async query to promise
const query = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    // Replace PostgreSQL $1, $2, etc. with SQLite ? placeholders
    let sqliteSql = sql.replace(/\$\d+/g, "?");

    // SQLite doesn't support ILIKE — replace with LIKE (SQLite LIKE is case-insensitive for ASCII)
    sqliteSql = sqliteSql.replace(/ILIKE/gi, "LIKE");

    // Handle RETURNING * clause — SQLite doesn't support it, so we strip it
    // and do a follow-up SELECT for the last inserted / updated row
    const hasReturning = /\bRETURNING\s+\*/i.test(sqliteSql);
    sqliteSql = sqliteSql.replace(/\s*RETURNING\s+\*/gi, "");

    // Detect what table is being modified so we can fetch the row back
    const tableMatch = sqliteSql.match(/(?:INSERT\s+(?:OR\s+\S+\s+)?INTO|UPDATE)\s+(\w+)/i);
    const tableName = tableMatch ? tableMatch[1] : null;

    const isSelect = sqliteSql.trim().toUpperCase().startsWith("SELECT");

    if (isSelect) {
      db.all(sqliteSql, params, (err, rows) => {
        if (err) reject(err);
        else resolve({ rows });
      });
    } else {
      db.run(sqliteSql, params, function (err) {
        if (err) {
          // Normalize unique constraint error code
          if (err.message && err.message.includes("UNIQUE constraint failed")) {
            err.code = "23505";
          }
          reject(err);
          return;
        }

        const lastID = this.lastID;
        const changes = this.changes;

        if (hasReturning && tableName && lastID) {
          // Fetch the row that was just inserted/updated
          db.all(`SELECT * FROM ${tableName} WHERE rowid = ?`, [lastID], (err2, rows) => {
            if (err2) reject(err2);
            else resolve({ rows: rows || [], lastID, changes });
          });
        } else {
          resolve({ rows: [], lastID, changes });
        }
      });
    }
  });
};

// Mock the pg Pool interface
const pool = {
  query: query,
  connect: async () => {
    return {
      query: query,
      release: () => {},
    };
  },
};

async function initDB() {
  // SQLite-compatible schema
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      name TEXT NOT NULL,
      reg_no TEXT
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS students (
      reg_no TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      department TEXT NOT NULL,
      year TEXT NOT NULL,
      section TEXT NOT NULL,
      email TEXT,
      phone TEXT
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reg_no TEXT NOT NULL REFERENCES students(reg_no),
      status TEXT NOT NULL,
      date TEXT NOT NULL,
      hour TEXT NOT NULL,
      department TEXT,
      year TEXT,
      section TEXT,
      marked_by TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS discipline (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reg_no TEXT NOT NULL REFERENCES students(reg_no),
      violation_type TEXT NOT NULL,
      reported_by TEXT NOT NULL,
      reported_by_role TEXT NOT NULL,
      notes TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Seed default users (using INSERT OR IGNORE for SQLite)
  await query(`
    INSERT OR IGNORE INTO users (username, password, role, name) VALUES
      ('admin',     'admin123',    'admin',    'Administrator'),
      ('teacher1',  'teacher123',  'teacher',  'Dr. Priya Sharma'),
      ('teacher2',  'teacher123',  'teacher',  'Prof. Raj Kumar'),
      ('teacher3',  'teacher123',  'teacher',  'Prof. Anitha Devi'),
      ('security1', 'security123', 'security', 'Security Officer Murugan'),
      ('security2', 'security123', 'security', 'Security Officer Rajan')
  `);

  // Seed sample students - CSE Department
  await query(`
    INSERT OR IGNORE INTO students (reg_no, name, department, year, section) VALUES
      ('21CS001', 'Arun Kumar',         'CSE', '3rd Year', 'A'),
      ('21CS002', 'Priya Devi',         'CSE', '3rd Year', 'A'),
      ('21CS003', 'Karthik Rajan',      'CSE', '3rd Year', 'B'),
      ('21CS004', 'Meena Selvam',       'CSE', '3rd Year', 'B'),
      ('21CS005', 'Dinesh Babu',        'CSE', '3rd Year', 'A'),
      ('21CS006', 'Kavitha Priya',      'CSE', '3rd Year', 'A'),
      ('21CS007', 'Surya Prakash',      'CSE', '3rd Year', 'B'),
      ('21CS008', 'Nithya Devi',        'CSE', '3rd Year', 'B'),
      ('22CS001', 'Harish Raj',         'CSE', '2nd Year', 'A'),
      ('22CS002', 'Sangeetha M',        'CSE', '2nd Year', 'A'),
      ('22CS003', 'Vinod Kumar',        'CSE', '2nd Year', 'B'),
      ('22CS004', 'Pooja Lakshmi',      'CSE', '2nd Year', 'B'),
      ('22CS005', 'Akash S',            'CSE', '2nd Year', 'A'),
      ('23CS001', 'Abishek Kumar',      'CSE', '1st Year', 'A'),
      ('23CS002', 'Divya R',            'CSE', '1st Year', 'A'),
      ('23CS003', 'Pranav M',           'CSE', '1st Year', 'B')
  `);

  // ECE Department
  await query(`
    INSERT OR IGNORE INTO students (reg_no, name, department, year, section) VALUES
      ('21EC001', 'Vijay Anand',        'ECE', '3rd Year', 'A'),
      ('21EC002', 'Lakshmi Priya',      'ECE', '3rd Year', 'A'),
      ('21EC003', 'Suresh Babu',        'ECE', '3rd Year', 'B'),
      ('21EC004', 'Ananya S',           'ECE', '3rd Year', 'A'),
      ('21EC005', 'Gowtham R',          'ECE', '3rd Year', 'B'),
      ('22EC001', 'Ranjith Kumar',      'ECE', '2nd Year', 'A'),
      ('22EC002', 'Sneha Priya',        'ECE', '2nd Year', 'A'),
      ('22EC003', 'Manoj S',            'ECE', '2nd Year', 'B'),
      ('23EC001', 'Kaviya M',           'ECE', '1st Year', 'A'),
      ('23EC002', 'Sathish R',          'ECE', '1st Year', 'B')
  `);

  // Mechanical Department
  await query(`
    INSERT OR IGNORE INTO students (reg_no, name, department, year, section) VALUES
      ('21ME001', 'Rajesh Pandian',     'Mechanical', '3rd Year', 'A'),
      ('21ME002', 'Divya Menon',        'Mechanical', '3rd Year', 'A'),
      ('21ME003', 'Siva Kumar',         'Mechanical', '3rd Year', 'B'),
      ('21ME004', 'Preethi S',          'Mechanical', '3rd Year', 'A'),
      ('22ME001', 'Girish M',           'Mechanical', '2nd Year', 'A'),
      ('22ME002', 'Poornima R',         'Mechanical', '2nd Year', 'B'),
      ('23ME001', 'Hari Prasad',        'Mechanical', '1st Year', 'A'),
      ('23ME002', 'Sindhu K',           'Mechanical', '1st Year', 'A')
  `);

  // Civil Department
  await query(`
    INSERT OR IGNORE INTO students (reg_no, name, department, year, section) VALUES
      ('21CI001', 'Abishek Nair',       'Civil', '3rd Year', 'A'),
      ('21CI002', 'Shalini Devi',       'Civil', '3rd Year', 'A'),
      ('21CI003', 'Murugesan P',        'Civil', '3rd Year', 'B'),
      ('22CI001', 'Jayakumar S',        'Civil', '2nd Year', 'A'),
      ('22CI002', 'Revathi M',          'Civil', '2nd Year', 'A'),
      ('23CI001', 'Deepak R',           'Civil', '1st Year', 'A')
  `);

  // IT Department
  await query(`
    INSERT OR IGNORE INTO students (reg_no, name, department, year, section) VALUES
      ('21IT001', 'Muthu Kumar',        'IT', '3rd Year', 'A'),
      ('21IT002', 'Saranya Raj',        'IT', '3rd Year', 'A'),
      ('21IT003', 'Balaji S',           'IT', '3rd Year', 'B'),
      ('21IT004', 'Keerthana D',        'IT', '3rd Year', 'B'),
      ('22IT001', 'Vignesh P',          'IT', '2nd Year', 'A'),
      ('22IT002', 'Nirmala K',          'IT', '2nd Year', 'A'),
      ('23IT001', 'Dhanush M',          'IT', '1st Year', 'A'),
      ('23IT002', 'Priyanka R',         'IT', '1st Year', 'B')
  `);

  // Seed student login accounts for key students
  await query(`
    INSERT OR IGNORE INTO users (username, password, role, name, reg_no) VALUES
      ('21CS001', 'student123', 'student', 'Arun Kumar',       '21CS001'),
      ('21CS002', 'student123', 'student', 'Priya Devi',       '21CS002'),
      ('21CS003', 'student123', 'student', 'Karthik Rajan',    '21CS003'),
      ('21CS004', 'student123', 'student', 'Meena Selvam',     '21CS004'),
      ('21EC001', 'student123', 'student', 'Vijay Anand',      '21EC001'),
      ('21EC002', 'student123', 'student', 'Lakshmi Priya',    '21EC002'),
      ('21ME001', 'student123', 'student', 'Rajesh Pandian',   '21ME001'),
      ('21ME002', 'student123', 'student', 'Divya Menon',      '21ME002'),
      ('21IT001', 'student123', 'student', 'Muthu Kumar',      '21IT001'),
      ('21IT002', 'student123', 'student', 'Saranya Raj',      '21IT002'),
      ('21CI001', 'student123', 'student', 'Abishek Nair',     '21CI001'),
      ('22CS001', 'student123', 'student', 'Harish Raj',       '22CS001')
  `);

  // Generate 500 dummy students
  const firstNames = ["Aarav","Vihaan","Aditya","Sai","Arjun","Ishan","Aryan","Krishna","Kabir","Atharv","Rudra","Ayaan","Rahul","Sanjay","Vikram","Deepak","Ravi","Raj","Karthik","Suresh","Ananya","Diya","Myra","Saanvi","Aditi","Priya","Kavya","Neha","Sneha","Riya","Ishita","Meera","Tanvi","Anushka","Nandini"];
  const lastNames = ["Kumar","Sharma","Singh","Reddy","Patil","Rajan","Nair","Menon","Iyer","Pillai","Das","Bose","Gupta","Verma","Yadav","Babu","Pandian","Devi","Selvam","Natarajan"];
  const depts = ["CSE","ECE","Mechanical","Civil","IT","EEE","AIDS"];
  const years = ["1st Year","2nd Year","3rd Year","4th Year"];
  const sections = ["A","B","C","D"];
  
  for (let i = 1; i <= 500; i++) {
    const d = depts[Math.floor(Math.random() * depts.length)];
    const y = years[Math.floor(Math.random() * years.length)];
    const s = sections[Math.floor(Math.random() * sections.length)];
    const name = firstNames[Math.floor(Math.random() * firstNames.length)] + " " + lastNames[Math.floor(Math.random() * lastNames.length)];
    // Generate regNo like 24CS101, 23EC050, etc.
    const yearPrefix = y === "1st Year" ? "24" : y === "2nd Year" ? "23" : y === "3rd Year" ? "22" : "21";
    const deptPrefix = d.substring(0,2).toUpperCase();
    const idNum = String(i).padStart(3, '0');
    const regNo = `${yearPrefix}${deptPrefix}${idNum}`;
    
    await query(
      "INSERT OR IGNORE INTO students (reg_no, name, department, year, section) VALUES ($1,$2,$3,$4,$5)",
      [regNo, name, d, y, s]
    );
  }

  console.log("Mock Database initialized and seeded with 550+ students.");
}

module.exports = { pool, initDB };

