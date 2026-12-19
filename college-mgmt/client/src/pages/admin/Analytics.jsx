import { useState, useEffect, useCallback } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { api, getApiError } from "../../hooks/useAuth";

export default function Analytics() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await api.get("/analytics/departments");
      setData(r.data);
    } catch (err) {
      setError(getApiError(err, "Failed to load department analytics."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) return <div className="loading">Loading analytics...</div>;

  return (
    <>
      <div className="page-header">
        <h1>Analytics</h1>
        <p>Department-wise attendance and discipline overview</p>
      </div>
      <div className="page-body">
        {error && (
          <div className="error-msg" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>{error}</span>
            <button className="btn btn-secondary btn-sm" onClick={loadAnalytics}>Retry</button>
          </div>
        )}

        {data.length === 0 && !error ? (
          <div className="card empty-state"><h3>No department data available yet</h3></div>
        ) : (
          <>
            <div className="chart-container">
              <div className="chart-title">Attendance % by Department</div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Bar dataKey="attendancePercentage" fill="#E07B54" name="Attendance %" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-container">
              <div className="chart-title">Discipline &amp; Gate Flags by Department</div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="disciplineFlagCount" fill="#ef4444" name="Flags" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <div className="section-title">Department Summary</div>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr><th>Department</th><th>Students</th><th>Records Marked</th><th>Attendance %</th><th>Flags</th></tr>
                  </thead>
                  <tbody>
                    {data.map((d) => (
                      <tr key={d.department}>
                        <td>{d.department}</td>
                        <td>{d.totalStudents}</td>
                        <td>{d.totalAttendanceRecords ?? 0}</td>
                        <td>
                          <span className={`badge ${d.attendancePercentage >= 75 ? "badge-green" : "badge-red"}`}>
                            {d.attendancePercentage}%
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${d.disciplineFlagCount > 0 ? "badge-orange" : "badge-green"}`}>
                            {d.disciplineFlagCount}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
