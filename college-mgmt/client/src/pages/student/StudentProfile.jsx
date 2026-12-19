import { useState, useEffect, useCallback } from "react";
import { api, useAuth, getApiError } from "../../hooks/useAuth";

export default function StudentProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    if (!user?.regNo) {
      setError("No register number is linked to your account.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const r = await api.get(`/students/${encodeURIComponent(user.regNo)}`);
      setProfile(r.data);
    } catch (err) {
      setError(getApiError(err, "Failed to load your student profile."));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (loading) return <div className="loading">Loading profile...</div>;
  if (error) {
    return (
      <div className="page-body">
        <div className="error-msg" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>{error}</span>
          <button className="btn btn-secondary btn-sm" onClick={loadProfile}>Retry</button>
        </div>
      </div>
    );
  }
  if (!profile) return <div className="loading">Profile not found</div>;

  const { student, attendancePercentage, attendanceRecords, disciplineFlags, todayFlags = [] } = profile;
  const present = attendanceRecords.filter((r) => r.status === "present").length;

  return (
    <>
      <div className="page-header">
        <h1>My Profile</h1>
        <p>Your attendance and discipline history</p>
      </div>
      <div className="page-body">
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="profile-header">
            <div className="profile-avatar">
              {student.name?.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
            </div>
            <div className="profile-info">
              <h2>{student.name}</h2>
              <p>{student.regNo} · {student.department} · {student.year} · Section {student.section}</p>
              {todayFlags.length > 0 && (
                <div style={{ marginTop: 8 }}>
                  <span className="badge badge-red">{todayFlags.length} flag(s) recorded today</span>
                </div>
              )}
            </div>
          </div>
          <div className="info-grid">
            {student.email && <div className="info-item"><label>Email</label><p>{student.email}</p></div>}
            {student.phone && <div className="info-item"><label>Phone</label><p>{student.phone}</p></div>}
          </div>
        </div>

        <div className="card" style={{ marginBottom: 20 }}>
          <div className="section-title">Attendance</div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ fontSize: 14, color: "#64748b" }}>{present} / {attendanceRecords.length} classes attended</span>
            <span style={{ fontWeight: 700, fontSize: 20, color: attendancePercentage >= 75 ? "#16a34a" : "#dc2626" }}>
              {attendancePercentage}%
            </span>
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{
                width: `${attendancePercentage}%`,
                background: attendancePercentage >= 75 ? "#22c55e" : "#ef4444",
              }}
            />
          </div>
          {attendanceRecords.length > 0 && attendancePercentage < 75 && (
            <div style={{ marginTop: 10, padding: "8px 12px", background: "#fee2e2", borderRadius: 6, fontSize: 13, color: "#dc2626" }}>
              Your attendance is below 75%. Please attend more classes to stay eligible.
            </div>
          )}
        </div>

        <div className="card" style={{ marginBottom: 20 }}>
          <div className="section-title">Recent Attendance ({attendanceRecords.length})</div>
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Date</th><th>Hour</th><th>Department</th><th>Marked By</th><th>Status</th></tr></thead>
              <tbody>
                {attendanceRecords.slice(0, 15).map((r) => (
                  <tr key={r.id}>
                    <td>{r.date}</td>
                    <td>{r.hour}</td>
                    <td>{r.department}</td>
                    <td>{r.markedBy || "—"}</td>
                    <td><span className={`badge ${r.status === "present" ? "badge-green" : "badge-red"}`}>{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {attendanceRecords.length === 0 && <div className="empty-state"><h3>No attendance records yet</h3></div>}
          </div>
        </div>

        <div className="card">
          <div className="section-title">Discipline &amp; Gate Flags ({disciplineFlags.length})</div>
          {disciplineFlags.length === 0 ? (
            <div style={{ padding: "16px 0", color: "#16a34a", fontWeight: 500 }}>No discipline flags on record</div>
          ) : (
            disciplineFlags.map((f) => (
              <div
                key={f.id}
                style={{
                  padding: "12px 14px",
                  background: f.category === "gate" ? "#fee2e2" : "#fef9c3",
                  borderRadius: 8,
                  marginBottom: 8,
                  borderLeft: `4px solid ${f.category === "gate" ? "#ef4444" : "#f59e0b"}`,
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 14 }}>
                  {f.violationType} <span style={{ fontSize: 11, fontWeight: 500, color: "#64748b", textTransform: "uppercase" }}>({f.category || "discipline"})</span>
                </div>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                  Reported by {f.reportedBy} ({f.reportedByRole}) · {new Date(f.timestamp).toLocaleString("en-IN")}
                </div>
                {f.notes && <div style={{ fontSize: 12, color: "#374151", marginTop: 4 }}>Note: {f.notes}</div>}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
