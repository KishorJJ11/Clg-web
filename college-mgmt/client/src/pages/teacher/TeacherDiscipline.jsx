import { useState, useEffect, useCallback } from "react";
import { api, getApiError } from "../../hooks/useAuth";
import { TEACHER_VIOLATIONS } from "../../constants";

export default function TeacherDiscipline() {
  const [regNo, setRegNo] = useState("");
  const [student, setStudent] = useState(null);
  const [violation, setViolation] = useState(TEACHER_VIOLATIONS[0]);
  const [notes, setNotes] = useState("");
  const [recentFlags, setRecentFlags] = useState([]);
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const loadRecentFlags = useCallback(async () => {
    try {
      const res = await api.get("/discipline", { params: { category: "discipline", limit: 10 } });
      setRecentFlags(res.data);
    } catch {
      // Keep UI usable even if recent log preview fails
    }
  }, []);

  useEffect(() => {
    loadRecentFlags();
  }, [loadRecentFlags]);

  const searchStudent = async (e) => {
    e.preventDefault();
    const cleaned = regNo.trim().toUpperCase();
    if (!cleaned) {
      setError("Please enter a register number.");
      return;
    }

    setSearching(true);
    setStudent(null);
    setSuccess("");
    setError("");
    try {
      const res = await api.get(`/students/${encodeURIComponent(cleaned)}`);
      setStudent(res.data);
    } catch (err) {
      setError(getApiError(err, "Student not found. Please check the register number."));
    } finally {
      setSearching(false);
    }
  };

  const submitFlag = async () => {
    if (!student?.student?.regNo) return;
    setSubmitting(true);
    setSuccess("");
    setError("");
    try {
      await api.post("/discipline", {
        regNo: student.student.regNo,
        violationType: violation,
        category: "discipline",
        notes: notes.trim(),
      });
      setSuccess(`Discipline flag raised for ${student.student.name} (${violation}).`);
      setNotes("");
      const [profileRes] = await Promise.all([
        api.get(`/students/${encodeURIComponent(student.student.regNo)}`),
        loadRecentFlags(),
      ]);
      setStudent(profileRes.data);
    } catch (err) {
      setError(getApiError(err, "Failed to submit discipline flag."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Discipline Flags</h1>
        <p>Search a student and raise a discipline violation</p>
      </div>
      <div className="page-body">
        <div className="card" style={{ maxWidth: 560, marginBottom: 24 }}>
          {success && <div className="success-msg">{success}</div>}
          {error && <div className="error-msg">{error}</div>}

          <form onSubmit={searchStudent}>
            <div className="form-group">
              <label className="form-label">Register Number</label>
              <div style={{ display: "flex", gap: 10 }}>
                <input
                  className="form-input"
                  value={regNo}
                  onChange={(e) => setRegNo(e.target.value.toUpperCase())}
                  placeholder="e.g. 21CS001"
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={searching}>
                  {searching ? "Searching..." : "Search"}
                </button>
              </div>
            </div>
          </form>

          {student?.student && (
            <div style={{ marginTop: 16 }}>
              <div
                style={{
                  padding: 14,
                  background: "var(--primary-xlight)",
                  border: "1px solid var(--primary-light)",
                  borderRadius: 10,
                  marginBottom: 16,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 15 }}>{student.student.name}</div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 3 }}>
                  {student.student.department} &middot; {student.student.year} &middot; Section {student.student.section}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                  Reg No: {student.student.regNo} &nbsp;|&nbsp; Attendance: {student.attendancePercentage}%
                </div>
                {student.todayFlags?.length > 0 && (
                  <div style={{ marginTop: 8, fontSize: 12, color: "#dc2626", fontWeight: 500 }}>
                    Already flagged today: {student.todayFlags.map((f) => f.violationType).join(", ")}
                  </div>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: 20 }}>
                <label className="form-label">Violation Type</label>
                <div className="pill-filters" style={{ marginBottom: 0 }}>
                  {TEACHER_VIOLATIONS.map((v) => (
                    <button
                      key={v}
                      className={`pill-filter ${violation === v ? "active" : ""}`}
                      onClick={() => setViolation(v)}
                      type="button"
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Notes (Optional)</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any additional details..."
                  style={{ resize: "vertical" }}
                />
              </div>

              <button
                className="btn btn-danger"
                onClick={submitFlag}
                disabled={submitting}
                style={{ width: "100%", justifyContent: "center" }}
              >
                {submitting ? "Submitting..." : "Raise Discipline Flag"}
              </button>
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-title">Recent Discipline Flags</div>
          {recentFlags.length === 0 ? (
            <div className="empty-state"><h3>No discipline flags logged yet</h3></div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr><th>Student</th><th>Reg No</th><th>Violation</th><th>Notes</th><th>Reported By</th><th>Time</th></tr>
                </thead>
                <tbody>
                  {recentFlags.map((f) => (
                    <tr key={f.id}>
                      <td>{f.studentName}</td>
                      <td><code>{f.regNo}</code></td>
                      <td><span className="badge badge-orange">{f.violationType}</span></td>
                      <td>{f.notes || "—"}</td>
                      <td>{f.reportedBy}</td>
                      <td>{new Date(f.timestamp).toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
