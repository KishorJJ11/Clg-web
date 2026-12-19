import { useState, useEffect, useCallback } from "react";
import { api, getApiError } from "../../hooks/useAuth";

function buildSummary(stats) {
  if (!stats) return "";
  if (stats.todayRecordedCount === 0) {
    return `No attendance has been marked yet today for ${stats.totalStudents} enrolled students. ${stats.todayDisciplineFlags} discipline/gate flag(s) logged today.`;
  }
  const standing =
    stats.todayAttendancePercentage >= 85
      ? "Strong turnout"
      : stats.todayAttendancePercentage >= 75
      ? "Attendance meets the 75% threshold"
      : "Attendance is below the 75% target";
  return `${standing}: ${stats.todayPresentCount} of ${stats.todayRecordedCount} recorded students are present today (${stats.todayAttendancePercentage}%). ${stats.todayDisciplineFlags} flag(s) logged today across ${stats.totalStudents} total students.`;
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/dashboard");
      setStats(res.data);
    } catch (err) {
      setError(getApiError(err, "Failed to load dashboard statistics."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <div className="loading">Loading dashboard...</div>;

  return (
    <>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Live overview for {new Date().toLocaleDateString("en-IN", { dateStyle: "full" })}</p>
      </div>
      <div className="page-body">
        {error && (
          <div className="error-msg" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>{error}</span>
            <button className="btn btn-secondary btn-sm" onClick={loadDashboard}>Retry</button>
          </div>
        )}

        {stats && (
          <>
            <div className="card" style={{ padding: "16px 20px", marginBottom: 20, borderLeft: "4px solid var(--primary)" }}>
              <h3 style={{ fontSize: 14, marginBottom: 6, color: "var(--primary-dark)" }}>Live Daily Summary</h3>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.5 }}>{buildSummary(stats)}</p>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">👥</div>
                <div className="stat-label">Total Students</div>
                <div className="stat-value">{stats.totalStudents ?? 0}</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">✅</div>
                <div className="stat-label">Today&apos;s Attendance</div>
                <div className="stat-value">{stats.todayAttendancePercentage ?? 0}%</div>
                <div className="stat-sub">
                  {stats.todayPresentCount ?? 0} present / {stats.todayAbsentCount ?? 0} absent
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">🚩</div>
                <div className="stat-label">Today&apos;s Flags</div>
                <div className="stat-value">{stats.todayDisciplineFlags ?? 0}</div>
                <div className="stat-sub">{stats.totalDisciplineFlags ?? 0} total all time</div>
              </div>
            </div>

            <div className="card">
              <div className="section-title">Recent Discipline &amp; Gate Flags</div>
              {!stats.recentFlags?.length ? (
                <div className="empty-state"><h3>No discipline flags recorded yet</h3></div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th><th>Reg No</th><th>Violation</th><th>Category</th><th>Reported By</th><th>Date &amp; Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentFlags.map((f) => (
                        <tr key={f.id}>
                          <td>{f.studentName}</td>
                          <td><code>{f.regNo}</code></td>
                          <td><span className="badge badge-orange">{f.violationType}</span></td>
                          <td style={{ textTransform: "capitalize" }}>{f.category || "discipline"}</td>
                          <td>{f.reportedBy}</td>
                          <td>{new Date(f.timestamp).toLocaleString("en-IN")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
