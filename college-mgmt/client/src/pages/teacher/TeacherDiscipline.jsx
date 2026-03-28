import { useState } from "react";
import { api } from "../../hooks/useAuth";

const VIOLATIONS = ["Improper Dress Code", "Shaving/Grooming Issues", "Uniform Violation", "ID Card Missing", "Late Entry"];

export default function TeacherDiscipline() {
  const [regNo, setRegNo] = useState("");
  const [student, setStudent] = useState(null);
  const [violation, setViolation] = useState(VIOLATIONS[0]);
  const [notes, setNotes] = useState("");
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const searchStudent = async (e) => {
    e.preventDefault();
    setSearching(true); setStudent(null); setSuccess(""); setError("");
    try {
      const res = await api.get(`/students/${regNo.trim()}`);
      // The API returns { student: {...}, todayFlags: [...], ... }
      if (res.data && res.data.student) {
        setStudent(res.data);
      } else {
        setError("Student not found. Please check the register number.");
      }
    } catch {
      setError("Student not found. Please check the register number.");
    } finally {
      setSearching(false);
    }
  };

  const submitFlag = async () => {
    if (!student?.student?.regNo) return;
    setSubmitting(true); setSuccess(""); setError("");
    try {
      await api.post("/discipline", {
        regNo: student.student.regNo,
        violationType: violation,
        notes: notes || "",
      });
      setSuccess(`Discipline flag raised for ${student.student.name}`);
      setNotes("");
      // Refresh to get updated flags
      const res = await api.get(`/students/${student.student.regNo}`);
      if (res.data && res.data.student) setStudent(res.data);
    } catch (err) {
      console.error("Flag submit error:", err);
      setError("Failed to submit flag. Please try again.");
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
        <div className="card" style={{ maxWidth: 540 }}>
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
                  {searching ? "..." : "Search"}
                </button>
              </div>
            </div>
          </form>

          {student && student.student && (
            <div style={{ marginTop: 16 }}>
              <div style={{
                padding: 14,
                background: "var(--primary-xlight)",
                border: "1px solid var(--primary-light)",
                borderRadius: 10,
                marginBottom: 16,
              }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{student.student.name}</div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 3 }}>
                  {student.student.department} &middot; {student.student.year} &middot; Section {student.student.section}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                  Reg No: {student.student.regNo} &nbsp;|&nbsp; Attendance: {student.attendancePercentage}%
                </div>
                {student.todayFlags && student.todayFlags.length > 0 && (
                  <div style={{ marginTop: 8, fontSize: 12, color: "#dc2626", fontWeight: 500 }}>
                    Already flagged today: {student.todayFlags.map((f) => f.violationType).join(", ")}
                  </div>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: 24 }}>
                <label className="form-label">Violation Type</label>
                <div className="pill-filters" style={{ marginBottom: 0 }}>
                  {VIOLATIONS.map((v) => (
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
      </div>
    </>
  );
}
