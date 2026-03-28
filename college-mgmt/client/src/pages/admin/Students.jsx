import { useState, useEffect } from "react";
import { api } from "../../hooks/useAuth";

const DEPTS = ["CSE", "ECE", "Mechanical", "Civil", "IT", "EEE", "AIDS", "Other"];
const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
const SECTIONS = ["A", "B", "C", "D"];

function StudentModal({ student, onClose, onSave }) {
  const [form, setForm] = useState(student || { regNo: "", name: "", department: "CSE", year: "1st Year", section: "A", email: "", phone: "" });
  const [error, setError] = useState("");
  const isEdit = !!student;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (isEdit) {
        await api.put(`/students/${form.regNo}`, form);
      } else {
        await api.post("/students", { ...form, regNo: form.regNo });
      }
      onSave();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save student");
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2>{isEdit ? "Edit Student" : "Add New Student"}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="error-msg">{error}</div>}
            <div className="form-group">
              <label className="form-label">Register Number *</label>
              <input className="form-input" value={form.regNo} onChange={(e) => setForm({ ...form, regNo: e.target.value })} disabled={isEdit} required />
            </div>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Department *</label>
                <select className="form-select" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                  {DEPTS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Year *</label>
                <select className="form-select" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}>
                  {YEARS.map((y) => <option key={y}>{y}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Section *</label>
                <select className="form-select" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}>
                  {SECTIONS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Student</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ProfileModal({ regNo, onClose }) {
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    api.get(`/students/${regNo}`).then((r) => setProfile(r.data));
  }, [regNo]);

  if (!profile) return <div className="modal-overlay"><div className="modal"><div className="loading">Loading...</div></div></div>;
  const { student, attendancePercentage, attendanceRecords, disciplineFlags } = profile;

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 640 }}>
        <div className="modal-header">
          <h2>Profile: {student.name}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="info-grid">
            <div className="info-item"><label>Reg No</label><p>{student.regNo}</p></div>
            <div className="info-item"><label>Department</label><p>{student.department}</p></div>
            <div className="info-item"><label>Year</label><p>{student.year}</p></div>
            <div className="info-item"><label>Section</label><p>{student.section}</p></div>
          </div>
          <div className="form-group">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span className="form-label">Attendance</span>
              <span style={{ fontWeight: 700, color: attendancePercentage >= 75 ? "#16a34a" : "#dc2626" }}>{attendancePercentage}%</span>
            </div>
            <div className="progress-bar"><div className="progress-fill" style={{ width: `${attendancePercentage}%`, background: attendancePercentage >= 75 ? "#22c55e" : "#ef4444" }} /></div>
            <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>{attendanceRecords.filter((r) => r.status === "present").length} present / {attendanceRecords.length} total</p>
          </div>
          <div className="section-title">Discipline Flags ({disciplineFlags.length})</div>
          {disciplineFlags.length === 0 ? <p style={{ color: "#94a3b8", fontSize: 14 }}>No flags</p> : (
            disciplineFlags.slice(0, 5).map((f) => (
              <div key={f.id} style={{ padding: "8px 12px", background: "#fef9c3", borderRadius: 6, marginBottom: 6, fontSize: 13 }}>
                <strong>{f.violationType}</strong> — {f.reportedBy} — {new Date(f.timestamp).toLocaleDateString()}
              </div>
            ))
          )}
        </div>
        <div className="modal-footer"><button className="btn btn-secondary" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}

export default function Students() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [filterDept, setFilterDept] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [modal, setModal] = useState(null); // null | { type: "add"|"edit"|"profile", data }
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params = {};
    if (filterDept) params.department = filterDept;
    if (filterYear) params.year = filterYear;
    if (search) params.search = search;
    api.get("/students", { params }).then((r) => setStudents(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filterDept, filterYear]);

  const handleSearch = (e) => { e.preventDefault(); load(); };

  const handleDelete = async (regNo) => {
    if (!window.confirm("Are you sure you want to delete this student?")) return;
    await api.delete(`/students/${regNo}`);
    load();
  };

  return (
    <>
      <div className="page-header">
        <h1>Student Management</h1>
        <p>Add, edit, and manage student records</p>
      </div>
      <div className="page-body">
        <div className="page-actions">
          <form onSubmit={handleSearch} style={{ display: "flex", gap: 8, flex: 1 }}>
            <input className="search-input" placeholder="Search by name..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <button type="submit" className="btn btn-secondary">Search</button>
          </form>
          <button className="btn btn-primary" onClick={() => setModal({ type: "add" })}>+ Add Student</button>
        </div>
        <div style={{ marginBottom: 24 }}>
          <div className="filter-group-label">Filter by Department</div>
          <div className="pill-filters">
            <button className={`pill-filter ${filterDept === "" ? "active" : ""}`} onClick={() => setFilterDept("")}>
              All Departments
            </button>
            {DEPTS.map((d) => (
              <button key={d} className={`pill-filter ${filterDept === d ? "active" : ""}`} onClick={() => setFilterDept(d)}>
                {d}
              </button>
            ))}
          </div>

          <div className="filter-group-label" style={{ marginTop: 12 }}>Filter by Year</div>
          <div className="pill-filters" style={{ marginBottom: 0 }}>
            <button className={`pill-filter ${filterYear === "" ? "active" : ""}`} onClick={() => setFilterYear("")}>
              All Years
            </button>
            {YEARS.map((y) => (
              <button key={y} className={`pill-filter ${filterYear === y ? "active" : ""}`} onClick={() => setFilterYear(y)}>
                {y}
              </button>
            ))}
          </div>
        </div>
        <div className="card">
          {loading ? <div className="loading">Loading...</div> : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr><th>Reg No</th><th>Name</th><th>Department</th><th>Year</th><th>Sec</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.reg_no || s.regNo}>
                      <td><code>{s.reg_no || s.regNo}</code></td>
                      <td>{s.name}</td>
                      <td>{s.department}</td>
                      <td>{s.year}</td>
                      <td>{s.section}</td>
                      <td style={{ display: "flex", gap: 6 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => setModal({ type: "profile", data: s.reg_no || s.regNo })}>Profile</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => setModal({ type: "edit", data: { regNo: s.reg_no || s.regNo, name: s.name, department: s.department, year: s.year, section: s.section, email: s.email || "", phone: s.phone || "" } })}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(s.reg_no || s.regNo)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {students.length === 0 && <div className="empty-state"><h3>No students found</h3></div>}
            </div>
          )}
        </div>
      </div>
      {modal?.type === "add" && <StudentModal onClose={() => setModal(null)} onSave={() => { setModal(null); load(); }} />}
      {modal?.type === "edit" && <StudentModal student={modal.data} onClose={() => setModal(null)} onSave={() => { setModal(null); load(); }} />}
      {modal?.type === "profile" && <ProfileModal regNo={modal.data} onClose={() => setModal(null)} />}
    </>
  );
}
