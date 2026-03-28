import { useState, useEffect } from "react";
import { api } from "../../hooks/useAuth";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [insight, setInsight] = useState("");
  const fullInsight = "Attendance in the CSE & Mechanical departments is up by 4.2% today. Late gate entries have dropped by 12% average across all years.";

  useEffect(() => {
    api.get("/dashboard").then((r) => setStats(r.data)).finally(() => setLoading(false));
    
    let i = 0;
    const interval = setInterval(() => {
      setInsight(fullInsight.slice(0, i));
      i++;
      if (i > fullInsight.length) clearInterval(interval);
    }, 35);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;

  return (
    <>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Overview for {new Date().toLocaleDateString("en-IN", { dateStyle: "full" })}</p>
      </div>
      <div className="page-body">
        
        <div className="card ai-insights-card" style={{ padding: "16px 20px", marginBottom: 20 }}>
          <h3>✨ JCE AI Insights</h3>
          <p className="ai-typing-text">{insight}<span style={{ opacity: 0.6 }}>|</span></p>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-label">Total Students</div>
            <div className="stat-value">{stats?.totalStudents ?? 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-label">Today's Attendance</div>
            <div className="stat-value">{stats?.todayAttendancePercentage ?? 0}%</div>
            <div className="stat-sub">{stats?.todayPresentCount} present / {stats?.todayAbsentCount} absent</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🚩</div>
            <div className="stat-label">Today's Flags</div>
            <div className="stat-value">{stats?.todayDisciplineFlags ?? 0}</div>
            <div className="stat-sub">{stats?.totalDisciplineFlags} total all time</div>
          </div>
        </div>

        <div className="card">
          <div className="section-title">Recent Discipline Flags</div>
          {stats?.recentFlags?.length === 0 ? (
            <div className="empty-state"><h3>No flags today</h3></div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Student</th><th>Reg No</th><th>Violation</th><th>Reported By</th><th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.recentFlags?.map((f) => (
                    <tr key={f.id}>
                      <td>{f.studentName}</td>
                      <td><code>{f.regNo}</code></td>
                      <td><span className="badge badge-orange">{f.violationType}</span></td>
                      <td>{f.reportedBy}</td>
                      <td>{new Date(f.timestamp).toLocaleTimeString("en-IN")}</td>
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
