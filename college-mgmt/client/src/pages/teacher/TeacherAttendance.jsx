import { useState } from "react";
import { api } from "../../hooks/useAuth";

const DEPTS = ["CSE", "ECE", "Mechanical", "Civil", "IT", "EEE", "AIDS"];
const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
const SECTIONS = ["A", "B", "C", "D"];
const HOURS = ["1st Hour", "2nd Hour", "3rd Hour", "4th Hour", "5th Hour", "6th Hour", "7th Hour"];

export default function TeacherAttendance() {
  const [dept, setDept] = useState("CSE");
  const [year, setYear] = useState("3rd Year");
  const [section, setSection] = useState("A");
  const [hour, setHour] = useState("1st Hour");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const loadStudents = async () => {
    setSuccess(""); setError("");
    const res = await api.get("/students", { params: { department: dept, year, section } });
    const initial = {};
    res.data.forEach((s) => { initial[s.reg_no || s.regNo] = "present"; });
    setStudents(res.data);
    setAttendance(initial);
    setLoaded(true);
  };

  const toggle = (regNo, status) => setAttendance((prev) => ({ ...prev, [regNo]: status }));

  const handleSubmit = async () => {
    setSubmitting(true); setSuccess(""); setError("");
    try {
      const records = students.map((s) => ({ regNo: s.reg_no || s.regNo, status: attendance[s.reg_no || s.regNo] || "present" }));
      await api.post("/attendance", { department: dept, year, section, hour, date, records });
      setSuccess(`Attendance submitted for ${records.length} students at ${new Date().toLocaleTimeString()}`);
      setLoaded(false); setStudents([]);
    } catch {
      setError("Failed to submit attendance. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Mark Attendance</h1>
        <p>Select class details and mark attendance for each student</p>
      </div>
      <div className="page-body">
        {success && <div className="success-msg">✅ {success}</div>}
        {error && <div className="error-msg">{error}</div>}
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ marginBottom: 20 }}>
            <div className="filter-group-label" style={{ marginBottom: 8 }}>Department</div>
            <div className="pill-filters" style={{ marginBottom: 16 }}>
              {DEPTS.map((d) => (
                <button key={d} className={`pill-filter ${dept === d ? "active" : ""}`} onClick={() => { setDept(d); setLoaded(false); }} type="button">{d}</button>
              ))}
            </div>

            <div className="filter-group-label" style={{ marginBottom: 8 }}>Year</div>
            <div className="pill-filters" style={{ marginBottom: 16 }}>
              {YEARS.map((y) => (
                <button key={y} className={`pill-filter ${year === y ? "active" : ""}`} onClick={() => { setYear(y); setLoaded(false); }} type="button">{y}</button>
              ))}
            </div>

            <div className="filter-group-label" style={{ marginBottom: 8 }}>Section & Hour</div>
            <div className="pill-filters" style={{ marginBottom: 16 }}>
              {SECTIONS.map((s) => (
                <button key={s} className={`pill-filter ${section === s ? "active" : ""}`} onClick={() => { setSection(s); setLoaded(false); }} type="button">Sec {s}</button>
              ))}
              <div style={{ width: 1, background: 'var(--border)', margin: '0 8px' }} />
              {HOURS.map((h) => (
                <button key={h} className={`pill-filter ${hour === h ? "active" : ""}`} onClick={() => setHour(h)} type="button">{h}</button>
              ))}
            </div>

            <div className="filter-group-label" style={{ marginBottom: 8 }}>Date</div>
            <input type="date" className="form-input" style={{ maxWidth: 240 }} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={loadStudents} style={{ width: "100%", justifyContent: "center" }}>
            {loaded ? "Reload Students List" : "Load Students List"}
          </button>
        </div>

        {loaded && (
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div className="section-title" style={{ margin: 0 }}>
                {students.length} students — {dept} {year} Sec {section}
              </div>
              <div style={{ fontSize: 13, color: "#64748b" }}>
                ✅ Present: {Object.values(attendance).filter((v) => v === "present").length} &nbsp;
                ❌ Absent: {Object.values(attendance).filter((v) => v === "absent").length}
              </div>
            </div>
            {students.length === 0 ? (
              <div className="empty-state"><h3>No students found</h3></div>
            ) : (
              <>
                {students.map((s) => {
                  const regNo = s.reg_no || s.regNo;
                  return (
                    <div className="attendance-row" key={regNo}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</div>
                        <div style={{ fontSize: 12, color: "#94a3b8" }}>{regNo}</div>
                      </div>
                      <div className="att-toggle">
                        <button className={`att-btn ${attendance[regNo] === "present" ? "present" : ""}`} onClick={() => toggle(regNo, "present")}>✅ Present</button>
                        <button className={`att-btn ${attendance[regNo] === "absent" ? "absent" : ""}`} onClick={() => toggle(regNo, "absent")}>❌ Absent</button>
                      </div>
                    </div>
                  );
                })}
                <div style={{ marginTop: 20, textAlign: "right" }}>
                  <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
                    {submitting ? "Submitting..." : "Submit Attendance"}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
