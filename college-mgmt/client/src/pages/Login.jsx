import { useState, useEffect } from "react";
import clgpic from "../assets/clgpic.avif";
import { useNavigate } from "react-router-dom";
import { useAuth, getApiError } from "../hooks/useAuth";

const GraduationCapIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
    <path d="M6 12v5c0 2.21 2.686 4 6 4s6-1.79 6-4v-5"/>
  </svg>
);

const ShieldIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);

const UsersIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);

const ChartIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>
  </svg>
);

const UserIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);

const LockIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);

const ROLES = [
  { id: "admin",    label: "Admin",    Icon: UserIcon },
  { id: "teacher",  label: "Teacher",  Icon: GraduationCapIcon },
  { id: "security", label: "Security", Icon: ShieldIcon },
  { id: "student",  label: "Student",  Icon: UsersIcon },
];

const ROLE_HOME = {
  admin: "/admin",
  teacher: "/teacher/attendance",
  security: "/security/gate",
  student: "/student/profile",
};

const FEATURES = [
  { Icon: ChartIcon, label: "Real-time Attendance Dashboard" },
  { Icon: UsersIcon, label: "Multi-role Academic Access" },
  { Icon: LockIcon,  label: "Secure Gate & Entry Tracking" },
];

const EyeIcon = ({ open }) => open ? (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
) : (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
  </svg>
);

const LogoBrief = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
    <path d="M6 12v5c0 2.21 2.686 4 6 4s6-1.79 6-4v-5"/>
  </svg>
);

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState("admin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    if (user && ROLE_HOME[user.role]) {
      navigate(ROLE_HOME[user.role], { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    try {
      const loggedIn = await login(username.trim(), password, role);
      navigate(ROLE_HOME[loggedIn.role] || "/", { replace: true });
    } catch (err) {
      setError(getApiError(err, "Invalid credentials. Please check your username, password & role."));
    } finally {
      setLoading(false);
    }
  };

  const currentRole = ROLES.find((r) => r.id === role);

  return (
    <div className="login-page">
      <div
        className="login-left"
        style={{
          backgroundImage: `url(${clgpic})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(160deg, rgba(17,17,17,0.82) 40%, rgba(224,123,84,0.55) 100%)",
            zIndex: 0,
          }}
        />
        <div className="login-left-brand" style={{ position: "relative", zIndex: 1 }}>
          <div className="brand-logo"><LogoBrief /></div>
          <span>JCE Portal</span>
        </div>

        <div className="login-tagline" style={{ position: "relative", zIndex: 1 }}>
          <h1>Smart <span>JCE</span><br />College<br />Management</h1>
          <p>
            A unified MERN platform for attendance tracking, student discipline,
            gate security, and academic analytics — backed by MongoDB.
          </p>
        </div>

        <div className="login-features" style={{ position: "relative", zIndex: 1 }}>
          {FEATURES.map(({ Icon, label }, i) => (
            <div className="login-feature" key={i}>
              <div className="feat-icon"><Icon /></div>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <div className="login-card-header">
            <div className="header-logo"><LogoBrief /></div>
            <h2>Welcome Back</h2>
            <p>Select your role and sign in to continue</p>
          </div>

          <div className="role-grid">
            {ROLES.map(({ id, label, Icon }) => (
              <button
                key={id}
                className={`role-btn ${role === id ? "selected" : ""}`}
                onClick={() => {
                  setRole(id);
                  setError("");
                }}
                type="button"
              >
                <Icon />
                {label}
              </button>
            ))}
          </div>

          <div className="login-divider">credentials</div>

          <form onSubmit={handleSubmit}>
            {error && <div className="error-msg">{error}</div>}

            <div className="form-group">
              <label className="form-label">
                {role === "student" ? "Register Number" : "Username"}
              </label>
              <input
                className="form-input"
                value={username}
                onChange={(e) => setUsername(role === "student" ? e.target.value.toUpperCase() : e.target.value)}
                placeholder={role === "student" ? "e.g. 21CS001" : `e.g. ${role}`}
                autoComplete="username"
                required
                autoFocus
              />
            </div>

            <div className="form-group" style={{ position: "relative" }}>
              <label className="form-label">Password</label>
              <input
                type={showPass ? "text" : "password"}
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                style={{ paddingRight: 44 }}
              />
              <button
                type="button"
                aria-label={showPass ? "Hide password" : "Show password"}
                onClick={() => setShowPass(!showPass)}
                style={{
                  position: "absolute",
                  right: 12,
                  top: 34,
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "#999",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <EyeIcon open={showPass} />
              </button>
            </div>

            <button className="login-submit-btn" type="submit" disabled={loading}>
              {loading ? "Signing in..." : `Sign in as ${currentRole?.label}`}
            </button>
          </form>

          <div className="login-demo-creds">
            <strong>Demo Credentials</strong>
            Admin: <b>admin</b> / <b>admin123</b> &nbsp;|&nbsp; Teacher: <b>teacher1</b> / <b>teacher123</b><br />
            Security: <b>security1</b> / <b>security123</b> &nbsp;|&nbsp; Student: <b>21CS001</b> / <b>student123</b>
          </div>
        </div>
      </div>
    </div>
  );
}
