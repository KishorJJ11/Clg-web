import { useState, useEffect, useCallback } from "react";
import { api, getApiError } from "../../hooks/useAuth";
import { GATE_VIOLATIONS } from "../../constants";

export default function GateEntry() {
  const [regNo, setRegNo] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [student, setStudent] = useState(null);
  const [violation, setViolation] = useState(GATE_VIOLATIONS[0]);
  const [notes, setNotes] = useState("");
  const [recentLogs, setRecentLogs] = useState([]);
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const loadRecentLogs = useCallback(async () => {
    try {
      const res = await api.get("/discipline", { params: { category: "gate", limit: 10 } });
      setRecentLogs(res.data);
    } catch {
      // Non-blocking preview
    }
  }, []);

  useEffect(() => {
    loadRecentLogs();
  }, [loadRecentLogs]);

  const fetchStudent = async (id) => {
    const cleaned = id.trim().toUpperCase();
    if (!cleaned) {
      setError("Please enter a register number or student name.");
      return;
    }

    setSearching(true);
    setStudent(null);
    setSuggestions([]);
    setSuccess("");
    setError("");
    try {
      const res = await api.get(`/students/${encodeURIComponent(cleaned)}`);
      setStudent(res.data);
    } catch {
      // Fallback: search by name or partial regNo
      try {
        const listRes = await api.get("/students", { params: { search: cleaned, limit: 5 } });
        if (listRes.data.length === 1) {
          const profileRes = await api.get(`/students/${encodeURIComponent(listRes.data[0].regNo)}`);
          setStudent(profileRes.data);
          setRegNo(listRes.data[0].regNo);
        } else if (listRes.data.length > 1) {
          setSuggestions(listRes.data);
        } else {
          setError("Student not found. Please check the register number or name.");
        }
      } catch (err) {
        setError(getApiError(err, "Student lookup failed."));
      }
    } finally {
      setSearching(false);
    }
  };

  const searchStudent = (e) => {
    e.preventDefault();
    fetchStudent(regNo);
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
        category: "gate",
        notes: notes.trim(),
      });
      setSuccess(
        `Gate violation logged for ${student.student.name} — ${violation} at ${new Date().toLocaleTimeString("en-IN")}`
      );
      setNotes("");
      const [profileRes] = await Promise.all([
        api.get(`/students/${encodeURIComponent(student.student.regNo)}`),
        loadRecentLogs(),
      ]);
      setStudent(profileRes.data);
    } catch (err) {
      setError(getApiError(err, "Failed to log gate entry."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Gate Entry</h1>
        <p>Look up a student by register number or name and log gate violations</p>
      </div>
      <div className="page-body">
        <div className="card" style={{ maxWidth: 560, marginBottom: 24 }}>
          {success && <div className="success-msg">{success}</div>}
          {error && <div className="error-msg">{error}</div>}

          <form onSubmit={searchStudent}>
            <div className="form-group">
              <label className="form-label">Register Number or Name</label>
              <div style={{ display: "flex", gap: 10 }}>
                <input
                  className="form-input"
                  value={regNo}
                  onChange={(e) => setRegNo(e.target.value)}
                  placeholder="e.g. 21CS001 or Arun"
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={searching}>
                  {searching ? "Searching..." : "Lookup"}
                </button>
              </div>
            </div>
          </form>

          {suggestions.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div className="form-label" style={{ marginBottom: 8 }}>Select matching student</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {suggestions.map((s) => (
                  <button
                    key={s.regNo}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ justifyContent: "space-between", padding: "8px 12px" }}
                    onClick={() => {
                      setRegNo(s.regNo);
                      fetchStudent(s.regNo);
                    }}
                  >
                    <span><strong>{s.name}</strong> ({s.regNo})</span>
                    <span>{s.department} · {s.year}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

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
                  Reg No: {student.student.regNo}
                </div>
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text)", marginBottom: 6 }}>Today&apos;s Flags:</div>
                  {!student.todayFlags?.length ? (
                    <span className="badge badge-green">No flags today</span>
                  ) : (
                    student.todayFlags.map((f, i) => (
                      <span key={f.id || i} className="badge badge-red" style={{ marginRight: 6, marginBottom: 4 }}>
                        {f.violationType}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 20 }}>
                <label className="form-label">Violation Type</label>
                <div className="pill-filters" style={{ marginBottom: 0 }}>
                  {GATE_VIOLATIONS.map((v) => (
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
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any gate entry details..."
                  style={{ resize: "vertical" }}
                />
              </div>

              <button
                className="btn btn-danger"
                onClick={submitFlag}
                disabled={submitting}
                style={{ width: "100%", justifyContent: "center" }}
              >
                {submitting ? "Logging..." : "Log Gate Violation"}
              </button>
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-title">Recent Gate Logs</div>
          {recentLogs.length === 0 ? (
            <div className="empty-state"><h3>No gate violations logged yet</h3></div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr><th>Student</th><th>Reg No</th><th>Violation</th><th>Notes</th><th>Logged By</th><th>Time</th></tr>
                </thead>
                <tbody>
                  {recentLogs.map((f) => (
                    <tr key={f.id}>
                      <td>{f.studentName}</td>
                      <td><code>{f.regNo}</code></td>
                      <td><span className="badge badge-red">{f.violationType}</span></td>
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
