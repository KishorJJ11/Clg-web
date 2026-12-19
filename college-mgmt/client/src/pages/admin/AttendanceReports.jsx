import { useState, useEffect, useCallback } from "react";
import { api, getApiError } from "../../hooks/useAuth";
import { DEPARTMENTS, YEARS, SECTIONS } from "../../constants";

const DEPT_OPTIONS = ["", ...DEPARTMENTS.filter((d) => d !== "Other")];
const YEAR_OPTIONS = ["", ...YEARS];
const SECTION_OPTIONS = ["", ...SECTIONS];

export default function AttendanceReports() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ department: "", year: "", section: "", date: "" });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filters.department) params.department = filters.department;
      if (filters.year) params.year = filters.year;
      if (filters.section) params.section = filters.section;
      if (filters.date) params.date = filters.date;
      const res = await api.get("/attendance", { params });
      setRecords(res.data);
    } catch (err) {
      setError(getApiError(err, "Failed to load attendance records."));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const handleExport = async () => {
    setExporting(true);
    setError("");
    try {
      const params = {};
      if (filters.department) params.department = filters.department;
      if (filters.year) params.year = filters.year;
      if (filters.section) params.section = filters.section;
      if (filters.date) params.date = filters.date;

      const res = await api.get("/attendance/export", { params, responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "text/csv;charset=utf-8;" }));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `attendance_export_${filters.date || "all"}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiError(err, "Failed to export attendance CSV."));
    } finally {
      setExporting(false);
    }
  };

  const presentCount = records.filter((r) => r.status === "present").length;
  const absentCount = records.length - presentCount;

  return (
    <>
      <div className="page-header">
        <h1>Attendance Reports</h1>
        <p>Filter, review, and export attendance records from MongoDB</p>
      </div>
      <div className="page-body">
        {error && <div className="error-msg">{error}</div>}

        <div style={{ marginBottom: 24 }}>
          <div className="filter-group-label">Filter by Department</div>
          <div className="pill-filters">
            {DEPT_OPTIONS.map((d) => (
              <button
                key={d || "All"}
                className={`pill-filter ${filters.department === d ? "active" : ""}`}
                onClick={() => setFilters((prev) => ({ ...prev, department: d }))}
              >
                {d || "All Departments"}
              </button>
            ))}
          </div>

          <div className="filter-group-label" style={{ marginTop: 12 }}>Filter by Year</div>
          <div className="pill-filters">
            {YEAR_OPTIONS.map((y) => (
              <button
                key={y || "All"}
                className={`pill-filter ${filters.year === y ? "active" : ""}`}
                onClick={() => setFilters((prev) => ({ ...prev, year: y }))}
              >
                {y || "All Years"}
              </button>
            ))}
          </div>

          <div className="filters-row" style={{ marginTop: 16 }}>
            <input
              type="date"
              className="filter-select"
              value={filters.date}
              onChange={(e) => setFilters((prev) => ({ ...prev, date: e.target.value }))}
              style={{ flex: 1, minWidth: 180 }}
            />
            <select
              className="filter-select"
              value={filters.section}
              onChange={(e) => setFilters((prev) => ({ ...prev, section: e.target.value }))}
            >
              {SECTION_OPTIONS.map((s) => (
                <option key={s || "All"} value={s}>{s ? `Section ${s}` : "All Sections"}</option>
              ))}
            </select>
            <button
              className="btn btn-secondary"
              onClick={() => setFilters({ department: "", year: "", section: "", date: "" })}
            >
              Reset Filters
            </button>
            <button className="btn btn-success" onClick={handleExport} disabled={exporting || records.length === 0}>
              {exporting ? "Exporting..." : "Export CSV"}
            </button>
          </div>
        </div>

        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, fontSize: 13, color: "var(--text-secondary)" }}>
            <span>Showing <strong>{records.length}</strong> record(s)</span>
            <span>Present: <strong style={{ color: "#16a34a" }}>{presentCount}</strong> &nbsp;|&nbsp; Absent: <strong style={{ color: "#dc2626" }}>{absentCount}</strong></span>
          </div>
          {loading ? (
            <div className="loading">Loading attendance records...</div>
          ) : (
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
