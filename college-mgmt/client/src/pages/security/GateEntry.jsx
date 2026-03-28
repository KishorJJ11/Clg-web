import { useState } from "react";
import { api } from "../../hooks/useAuth";

const VIOLATIONS = ["No ID Card", "No Helmet", "Late Entry", "Improper Uniform", "Unauthorized Entry"];

export default function GateEntry() {
  const [regNo, setRegNo] = useState("");
  const [student, setStudent] = useState(null);
  const [violation, setViolation] = useState(VIOLATIONS[0]);
  const [notes, setNotes] = useState("");
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);

  const fetchStudent = async (id) => {
    setSearching(true); setStudent(null); setSuccess(""); setError("");
    try {
      const res = await api.get(`/students/${id}`);
      if (res.data && res.data.student) setStudent(res.data);
      else setError("Student not found. Please check the register number.");
    } catch {
      setError("Student not found. Please check the register number.");
    } finally {
      setSearching(false);
    }
  };

  const searchStudent = (e) => {
    e.preventDefault();
    fetchStudent(regNo.trim());
  };

  const handleAiScan = () => {
    setScanning(true); setRegNo(""); setStudent(null); setSuccess(""); setError("");
    setTimeout(() => {
      const simulatedId = "24ME034"; // Fake AI-scanned ID
      setRegNo(simulatedId);
      setScanning(false);
      fetchStudent(simulatedId);
    }, 1800);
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
      const newFlag = { violationType: violation, reportedByRole: "security", timestamp: new Date().toISOString() };
      setStudent((prev) => ({ ...prev, todayFlags: [...(prev.todayFlags || []), newFlag] }));
      setSuccess(`Gate entry logged for ${student.student.name} — ${violation} at ${new Date().toLocaleTimeString()}`);
      setNotes("");
    } catch (err) {
      console.error("Gate entry error:", err);
      setError("Failed to log entry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Gate Entry</h1>
        <p>Search a student and log gate violations</p>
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
                  disabled={scanning}
                />
                <button type="submit" className="btn btn-primary" disabled={searching || scanning}>
                  {searching ? "..." : "Search"}
                </button>
                <button 
                  type="button" 
                  className={`btn ai-scan-btn ${scanning ? "scanning" : ""}`} 
                  onClick={handleAiScan}
                  disabled={scanning || searching}
                >
                  {scanning ? "📷 Scanning Face..." : "✨ AI Scan"}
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
                  Reg No: {student.student.regNo}
                </div>
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text)", marginBottom: 6 }}>Today's Flags:</div>
                  {!student.todayFlags || student.todayFlags.length === 0 ? (
                    <span className="badge badge-green">No flags today</span>
                  ) : (
                    student.todayFlags.map((f, i) => (
                      <span key={i} className="badge badge-red" style={{ marginRight: 6, marginBottom: 4 }}>
                        {f.violationType}
                      </span>
                    ))
                  )}
                </div>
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
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any details..."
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
      </div>
    </>
  );
}
