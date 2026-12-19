import { useState, useEffect, useCallback, useId, useRef } from "react";
import { api, getApiError } from "../../hooks/useAuth";
import { DEPARTMENTS, YEARS, SECTIONS } from "../../constants";

function Modal({ title, onClose, maxWidth, children }) {
  const titleId = useId();
  const modalRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    modalRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocus && typeof previousFocus.focus === "function") {
        previousFocus.focus();
      }
    };
  }, []);

  const handleBackdropMouseDown = (e) => {
    if (e.target === e.currentTarget) onCloseRef.current();
  };

  return (
    <div className="modal-overlay" onMouseDown={handleBackdropMouseDown}>
      <div
        ref={modalRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={maxWidth ? { maxWidth } : undefined}
      >
        <div className="modal-header">
          <h2 id={titleId}>{title}</h2>
          <button
            className="modal-close"
            onClick={onClose}
            type="button"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function StudentModal({ student, onClose, onSave }) {
  const isEdit = !!student;
  const [form, setForm] = useState(
    student
      ? { ...student, email: student.email || "", phone: student.phone || "" }
      : {
          regNo: "",
          name: "",
          department: "CSE",
          year: "1st Year",
          section: "A",
          email: "",
          phone: "",
          createLogin: false,
          password: "",
        }
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.createLogin && (!form.password || form.password.length < 6)) {
      setError("Student portal password must be at least 6 characters.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        regNo: form.regNo.trim().toUpperCase(),
        name: form.name.trim(),
        department: form.department,
        year: form.year,
        section: form.section,
        email: form.email.trim(),
        phone: form.phone.trim(),
        ...(isEdit ? {} : { createLogin: form.createLogin, password: form.password }),
      };

      if (isEdit) {
        await api.put(`/students/${encodeURIComponent(form.regNo)}`, payload);
      } else {
        await api.post("/students", payload);
      }
      onSave(isEdit ? `Updated student ${payload.regNo}` : `Added student ${payload.regNo}`);
    } catch (err) {
      setError(getApiError(err, "Failed to save student."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={isEdit ? "Edit Student" : "Add New Student"} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="modal-body">
          {error && <div className="error-msg" role="alert">{error}</div>}
          <div className="form-group">
            <label className="form-label" htmlFor="student-regNo">Register Number *</label>
            <input
              id="student-regNo"
              className="form-input"
              value={form.regNo}
              onChange={(e) => setForm({ ...form, regNo: e.target.value.toUpperCase() })}
              placeholder="e.g. 24CS001"
              disabled={isEdit}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="student-name">Full Name *</label>
            <input
              id="student-name"
              className="form-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Student full name"
              maxLength={100}
              required
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="student-dept">Department *</label>
              <select
                id="student-dept"
                className="form-select"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              >
                {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="student-year">Year *</label>
              <select
                id="student-year"
                className="form-select"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
              >
                {YEARS.map((y) => <option key={y}>{y}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="student-section">Section *</label>
              <select
                id="student-section"
                className="form-select"
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value })}
              >
                {SECTIONS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="student-email">Email</label>
              <input
                id="student-email"
                className="form-input"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="student@jce.edu"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="student-phone">Phone</label>
              <input
                id="student-phone"
                className="form-input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9876543210"
              />
            </div>
          </div>
          {!isEdit && (
            <div className="form-group" style={{ marginTop: 8 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={form.createLogin}
                  onChange={(e) => setForm({ ...form, createLogin: e.target.checked })}
                />
                Create student portal login account
              </label>
              {form.createLogin && (
                <input
                  className="form-input"
                  type="password"
                  aria-label="Initial student portal password"
                  style={{ marginTop: 8 }}
                  placeholder="Initial password (min 6 characters)"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
              )}
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Student"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ProfileModal({ regNo, onClose }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/students/${encodeURIComponent(regNo)}`, { signal: controller.signal })
      .then((r) => setProfile(r.data))
      .catch((err) => {
        if (err.code === "ERR_CANCELED") return;
        setError(getApiError(err, "Failed to load profile."));
      });
    return () => controller.abort();
  }, [regNo]);

  return (
    <Modal
      title={profile ? `Profile: ${profile.student.name}` : "Student Profile"}
      onClose={onClose}
      maxWidth={640}
    >
      <div className="modal-body">
        {error && <div className="error-msg" role="alert">{error}</div>}
        {!profile && !error && <div className="loading" role="status">Loading profile...</div>}
        {profile && (
          <>
            <div className="info-grid">
              <div className="info-item"><label>Reg No</label><p>{profile.student.regNo}</p></div>
              <div className="info-item"><label>Department</label><p>{profile.student.department}</p></div>
              <div className="info-item"><label>Year</label><p>{profile.student.year}</p></div>
              <div className="info-item"><label>Section</label><p>{profile.student.section}</p></div>
            </div>
            <div className="form-group">
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="form-label">Attendance</span>
                <span style={{ fontWeight: 700, color: profile.attendancePercentage >= 75 ? "#16a34a" : "#dc2626" }}>
                  {profile.attendancePercentage}%
                </span>
              </div>
              <div
                className="progress-bar"
                role="progressbar"
                aria-label="Student attendance percentage"
                aria-valuenow={profile.attendancePercentage}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="progress-fill"
                  style={{
                    width: `${profile.attendancePercentage}%`,
                    background: profile.attendancePercentage >= 75 ? "#22c55e" : "#ef4444",
                  }}
                />
              </div>
              <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>
                {profile.attendanceRecords.filter((r) => r.status === "present").length} present / {profile.attendanceRecords.length} total
              </p>
            </div>
            <div className="section-title">Discipline Flags ({profile.disciplineFlags.length})</div>
            {profile.disciplineFlags.length === 0 ? (
              <p style={{ color: "#94a3b8", fontSize: 14 }}>No flags recorded</p>
            ) : (
              profile.disciplineFlags.slice(0, 5).map((f) => (
                <div key={f.id} style={{ padding: "8px 12px", background: "#fef9c3", borderRadius: 6, marginBottom: 6, fontSize: 13 }}>
                  <strong>{f.violationType}</strong> — {f.reportedBy} — {new Date(f.timestamp).toLocaleDateString("en-IN")}
                </div>
              ))
            )}
          </>
        )}
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}

export default function Students() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [filterDept, setFilterDept] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filterDept) params.department = filterDept;
      if (filterYear) params.year = filterYear;
      if (filterSection) params.section = filterSection;
      if (appliedSearch.trim()) params.search = appliedSearch.trim();
      const r = await api.get("/students", { params });
      setStudents(r.data);
    } catch (err) {
      setError(getApiError(err, "Failed to load students."));
    } finally {
      setLoading(false);
    }
  }, [filterDept, filterYear, filterSection, appliedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSearch = (e) => {
    e.preventDefault();
    setAppliedSearch(search);
  };

  const handleReset = () => {
    setSearch("");
    setAppliedSearch("");
    setFilterDept("");
    setFilterYear("");
    setFilterSection("");
  };

  const handleDelete = async (regNo) => {
    if (!window.confirm(`Delete student ${regNo} and all their attendance/discipline records?`)) return;
    setError("");
    setSuccess("");
    try {
      await api.delete(`/students/${encodeURIComponent(regNo)}`);
      setSuccess(`Student ${regNo} deleted.`);
      load();
    } catch (err) {
      setError(getApiError(err, "Failed to delete student."));
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Student Management</h1>
        <p>Add, edit, search, and manage student records ({students.length} shown)</p>
      </div>
      <div className="page-body">
        {success && <div className="success-msg" role="status">{success}</div>}
        {error && <div className="error-msg" role="alert">{error}</div>}

        <div className="page-actions">
          <form onSubmit={handleSearch} style={{ display: "flex", gap: 8, flex: 1 }}>
            <input
              className="search-input"
              aria-label="Search students by name or register number"
              placeholder="Search by name or register number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary">Search</button>
            {(appliedSearch || filterDept || filterYear || filterSection) && (
              <button type="button" className="btn btn-secondary" onClick={handleReset}>Clear</button>
            )}
          </form>
          <button className="btn btn-primary" onClick={() => { setSuccess(""); setModal({ type: "add" }); }}>
            + Add Student
          </button>
        </div>

        <div style={{ marginBottom: 24 }}>
          <div className="filter-group-label">Filter by Department</div>
          <div className="pill-filters">
            <button className={`pill-filter ${filterDept === "" ? "active" : ""}`} onClick={() => setFilterDept("")}>
              All Departments
            </button>
            {DEPARTMENTS.map((d) => (
              <button key={d} className={`pill-filter ${filterDept === d ? "active" : ""}`} onClick={() => setFilterDept(d)}>
                {d}
              </button>
            ))}
          </div>

          <div className="filter-group-label" style={{ marginTop: 12 }}>Filter by Year &amp; Section</div>
          <div className="pill-filters" style={{ marginBottom: 0 }}>
            <button className={`pill-filter ${filterYear === "" ? "active" : ""}`} onClick={() => setFilterYear("")}>
              All Years
            </button>
            {YEARS.map((y) => (
              <button key={y} className={`pill-filter ${filterYear === y ? "active" : ""}`} onClick={() => setFilterYear(y)}>
                {y}
              </button>
            ))}
            <select
              className="filter-select"
              aria-label="Filter by section"
              value={filterSection}
              onChange={(e) => setFilterSection(e.target.value)}
            >
              <option value="">All Sections</option>
              {SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
            </select>
          </div>
        </div>

        <div className="card">
          {loading ? (
            <div className="loading" role="status">Loading students...</div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr><th>Reg No</th><th>Name</th><th>Department</th><th>Year</th><th>Sec</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.regNo}>
                      <td><code>{s.regNo}</code></td>
                      <td>{s.name}</td>
                      <td>{s.department}</td>
                      <td>{s.year}</td>
                      <td>{s.section}</td>
                      <td style={{ display: "flex", gap: 6 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => setModal({ type: "profile", data: s.regNo })}>
                          Profile
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => setModal({ type: "edit", data: s })}>
                          Edit
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(s.regNo)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {students.length === 0 && <div className="empty-state"><h3>No students match your filters</h3></div>}
            </div>
          )}
        </div>
      </div>

      {modal?.type === "add" && (
        <StudentModal
          onClose={() => setModal(null)}
          onSave={(msg) => {
            setModal(null);
            setSuccess(msg);
            load();
          }}
        />
      )}
      {modal?.type === "edit" && (
        <StudentModal
          student={modal.data}
          onClose={() => setModal(null)}
          onSave={(msg) => {
            setModal(null);
            setSuccess(msg);
            load();
          }}
        />
      )}
      {modal?.type === "profile" && <ProfileModal regNo={modal.data} onClose={() => setModal(null)} />}
    </>
  );
}
