import { useState } from "react";
import { api, getApiError } from "../../hooks/useAuth";
import { DEPARTMENTS, YEARS, SECTIONS, HOURS } from "../../constants";

const DEPT_LIST = DEPARTMENTS.filter((d) => d !== "Other");

export default function TeacherAttendance() {
  const [dept, setDept] = useState("CSE");
  const [year, setYear] = useState("3rd Year");
  const [section, setSection] = useState("A");
  const [hour, setHour] = useState("1st Hour");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const loadStudents = async () => {
    setSuccess("");
    setError("");
    setLoadingList(true);
    try {
      const [stuRes, existingRes] = await Promise.all([
        api.get("/students", { params: { department: dept, year, section } }),
        api.get("/attendance", { params: { department: dept, year, section, date } }),
      ]);

      const existingForHour = new Map(
        existingRes.data
          .filter((r) => r.hour === hour)
          .map((r) => [r.regNo, r.status])
      );

      const initial = {};
      stuRes.data.forEach((s) => {
        initial[s.regNo] = existingForHour.get(s.regNo) || "present";
      });

      setStudents(stuRes.data);
      setAttendance(initial);
      setLoaded(true);
    } catch (err) {
      setError(getApiError(err, "Failed to load students list."));
    } finally {
      setLoadingList(false);
    }
  };

  const toggle = (regNo, status) => setAttendance((prev) => ({ ...prev, [regNo]: status }));

  const markAll = (status) => {
    const next = {};
    students.forEach((s) => {
      next[s.regNo] = status;
    });
    setAttendance(next);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setSuccess("");
    setError("");
    try {
      const records = students.map((s) => ({
        regNo: s.regNo,
        status: attendance[s.regNo] || "present",
      }));
      const res = await api.post("/attendance", {
        department: dept,
        year,
        section,
        hour,
        date,
        records,
      });
      setSuccess(
        `${res.data.message || `Attendance saved for ${records.length} students`} (${hour}, ${date}) at ${new Date().toLocaleTimeString("en-IN")}`
      );
      setLoaded(false);
      setStudents([]);
    } catch (err) {
      setError(getApiError(err, "Failed to submit attendance. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const presentCount = Object.values(attendance).filter((v) => v === "present").length;
  const absentCount = Object.values(attendance).filter((v) => v === "absent").length;

  return (
    <>
      <div className="page-header">
        <h1>Mark Attendance</h1>
        <p>Select class details and save attendance (re-submitting updates the same slot)</p>
      </div>
      <div className="page-body">
        {success && <div className="success-msg">{success}</div>}
        {error && <div className="error-msg">{error}</div>}
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ marginBottom: 20 }}>
            <div className="filter-group-label" style={{ marginBottom: 8 }}>Department</div>
            <div className="pill-filters" style={{ marginBottom: 16 }}>
              {DEPT_LIST.map((d) => (
                <button
                  key={d}
                  className={`pill-filter ${dept === d ? "active" : ""}`}
                  onClick={() => { setDept(d); setLoaded(false); }}
                  type="button"
                >
                  {d}
                </button>
              ))}
            </div>

            <div className="filter-group-label" style={{ marginBottom: 8 }}>Year</div>
            <div className="pill-filters" style={{ marginBottom: 16 }}>
              {YEARS.map((y) => (
                <button
                  key={y}
                  className={`pill-filter ${year === y ? "active" : ""}`}
                  onClick={() => { setYear(y); setLoaded(false); }}
                  type="button"
                >
                  {y}
                </button>
              ))}
            </div>

            <div className="filter-group-label" style={{ marginBottom: 8 }}>Section &amp; Hour</div>
            <div className="pill-filters" style={{ marginBottom: 16 }}>
              {SECTIONS.map((s) => (
                <button
                  key={s}
                  className={`pill-filter ${section === s ? "active" : ""}`}
                  onClick={() => { setSection(s); setLoaded(false); }}
                  type="button"
                >
                  Sec {s}
                </button>
              ))}
              <div style={{ width: 1, background: "var(--border)", margin: "0 8px" }} />
              {HOURS.map((h) => (
                <button
                  key={h}
                  className={`pill-filter ${hour === h ? "active" : ""}`}
                  onClick={() => { setHour(h); setLoaded(false); }}
                  type="button"
                >
                  {h}
                </button>
              ))}
            </div>

            <div className="filter-group-label" style={{ marginBottom: 8 }}>Date</div>
            <input
              type="date"
              className="form-input"
              style={{ maxWidth: 240 }}
              value={date}
              onChange={(e) => { setDate(e.target.value); setLoaded(false); }}
            />
          </div>
          <button
            className="btn btn-primary"
            onClick={loadStudents}
            disabled={loadingList}
            style={{ width: "100%", justifyContent: "center" }}
          >
            {loadingList ? "Loading..." : loaded ? "Reload Students List" : "Load Students List"}
          </button>
        </div>

        {loaded && (
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
              <div className="section-title" style={{ margin: 0 }}>
                {students.length} students — {dept} {year} Sec {section} ({hour})
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#64748b" }}>
                <span>Present: <strong style={{ color: "#16a34a" }}>{presentCount}</strong></span>
                <span>Absent: <strong style={{ color: "#dc2626" }}>{absentCount}</strong></span>
                {students.length > 0 && (
                  <>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => markAll("present")}>All Present</button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => markAll("absent")}>All Absent</button>
                  </>
                )}
              </div>
            </div>
            {students.length === 0 ? (
              <div className="empty-state"><h3>No students found for this class</h3></div>
            ) : (
              <>
                {students.map((s) => (
                  <div className="attendance-row" key={s.regNo}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</div>
                      <div style={{ fontSize: 12, color: "#94a3b8" }}>{s.regNo}</div>
                    </div>
                    <div className="att-toggle">
                      <button
                        type="button"
                        className={`att-btn ${attendance[s.regNo] === "present" ? "present" : ""}`}
                        onClick={() => toggle(s.regNo, "present")}
                      >
                        Present
                      </button>
                      <button
                        type="button"
                        className={`att-btn ${attendance[s.regNo] === "absent" ? "absent" : ""}`}
                        onClick={() => toggle(s.regNo, "absent")}
                      >
                        Absent
                      </button>
                    </div>
                  </div>
                ))}
                <div style={{ marginTop: 20, textAlign: "right" }}>
                  <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
                    {submitting ? "Saving..." : "Submit Attendance"}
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
