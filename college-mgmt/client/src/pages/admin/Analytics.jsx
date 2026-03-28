import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { api } from "../../hooks/useAuth";

export default function Analytics() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/analytics/departments").then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading analytics...</div>;

  return (
    <>
      <div className="page-header">
        <h1>Analytics</h1>
        <p>Department-wise performance overview</p>
      </div>
      <div className="page-body">
        <div className="chart-container">
          <div className="chart-title">Attendance % by Department</div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="department" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
              <Tooltip formatter={(v) => `${v}%`} />
              <Bar dataKey="attendancePercentage" fill="#2563eb" name="Attendance %" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-container">
          <div className="chart-title">Discipline Flags by Department</div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="department" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="disciplineFlagCount" fill="#ef4444" name="Discipline Flags" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <div className="section-title">Department Summary</div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Department</th><th>Students</th><th>Attendance %</th><th>Discipline Flags</th></tr>
              </thead>
              <tbody>
                {data.map((d) => (
                  <tr key={d.department}>
                    <td>{d.department}</td>
                    <td>{d.totalStudents}</td>
                    <td>
                      <span className={`badge ${d.attendancePercentage >= 75 ? "badge-green" : "badge-red"}`}>
                        {d.attendancePercentage}%
                      </span>
                    </td>
                    <td><span className={`badge ${d.disciplineFlagCount > 0 ? "badge-orange" : "badge-green"}`}>{d.disciplineFlagCount}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
