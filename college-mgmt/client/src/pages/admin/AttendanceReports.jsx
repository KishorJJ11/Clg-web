import { useState, useEffect } from "react";
import { api } from "../../hooks/useAuth";

const DEPTS = ["", "CSE", "ECE", "Mechanical", "Civil", "IT", "EEE", "AIDS"];
const YEARS = ["", "1st Year", "2nd Year", "3rd Year", "4th Year"];
const SECTIONS = ["", "A", "B", "C", "D"];

export default function AttendanceReports() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ department: "", year: "", section: "", date: "" });

  const load = () => {
    setLoading(true);
    const params = {};
    if (filters.department && filters.department !== "All") params.department = filters.department;
    if (filters.year && filters.year !== "All") params.year = filters.year;
    if (filters.section) params.section = filters.section;
    if (filters.date) params.date = filters.date;
    api.get("/attendance", { params }).then((r) => setRecords(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleExport = () => {
    const params = new URLSearchParams();
    if (filters.department && filters.department !== "All") params.set("department", filters.department);
    if (filters.year && filters.year !== "All") params.set("year", filters.year);
    if (filters.section) params.set("section", filters.section);
    window.open(`/api/attendance/export?${params}`, "_blank");
  };

  return (
    <>
      <div className="page-header">
        <h1>Attendance Reports</h1>
        <p>View and export attendance data</p>
      </div>
      <div className="page-body">
        <div style={{ marginBottom: 24 }}>
          <div className="filter-group-label">Filter by Department</div>
          <div className="pill-filters">
            {DEPTS.map((d) => (
              <button key={d || "All"} className={`pill-filter ${filters.department === d ? "active" : ""}`} onClick={() => setFilters({ ...filters, department: d })}>
                {d || "All Departments"}
              </button>
            ))}
          </div>

          <div className="filter-group-label" style={{ marginTop: 12 }}>Filter by Year</div>
          <div className="pill-filters">
            {YEARS.map((y) => (
              <button key={y || "All"} className={`pill-filter ${filters.year === y ? "active" : ""}`} onClick={() => setFilters({ ...filters, year: y })}>
                {y || "All Years"}
              </button>
            ))}
          </div>

          <div className="filters-row" style={{ marginTop: 16 }}>
            <input type="date" className="filter-select" value={filters.date} onChange={(e) => setFilters({ ...filters, date: e.target.value })} style={{ flex: 1, minWidth: 200 }} />
            <select className="filter-select" value={filters.section} onChange={(e) => setFilters({ ...filters, section: e.target.value })}>
              {SECTIONS.map((s) => <option key={s} value={s}>{s || "All Sections"}</option>)}
            </select>
            <button className="btn btn-primary" onClick={load}>Filter Results</button>
            <button className="btn btn-success" onClick={handleExport}>⬇ Export CSV</button>
          </div>
        </div>
        <div className="card">
          {loading ? <div className="loading">Loading...</div> : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr><th>Reg No</th><th>Name</th><th>Dept</th><th>Year</th><th>Sec</th><th>Date</th><th>Hour</th><th>Status</th><th>Marked By</th></tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.id}>
                      <td><code>{r.regNo}</code></td>
                      <td>{r.studentName || "—"}</td>
                      <td>{r.department}</td>
                      <td>{r.year}</td>
                      <td>{r.section}</td>
                      <td>{r.date}</td>
                      <td>{r.hour}</td>
                      <td>
                        <span className={`badge ${r.status === "present" ? "badge-green" : "badge-red"}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>{r.markedBy || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {records.length === 0 && <div className="empty-state"><h3>No attendance records found</h3></div>}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
