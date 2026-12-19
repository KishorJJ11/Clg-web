import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AppLayout from "./components/AppLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/admin/Dashboard";
import Students from "./pages/admin/Students";
import AttendanceReports from "./pages/admin/AttendanceReports";
import Analytics from "./pages/admin/Analytics";
import TeacherAttendance from "./pages/teacher/TeacherAttendance";
import TeacherDiscipline from "./pages/teacher/TeacherDiscipline";
import GateEntry from "./pages/security/GateEntry";
import StudentProfile from "./pages/student/StudentProfile";

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading session...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "admin") return <Navigate to="/admin" replace />;
  if (user.role === "teacher") return <Navigate to="/teacher/attendance" replace />;
  if (user.role === "security") return <Navigate to="/security/gate" replace />;
  if (user.role === "student") return <Navigate to="/student/profile" replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<HomeRedirect />} />

          <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AppLayout><Dashboard /></AppLayout></ProtectedRoute>} />
          <Route path="/admin/students" element={<ProtectedRoute roles={["admin"]}><AppLayout><Students /></AppLayout></ProtectedRoute>} />
          <Route path="/admin/attendance" element={<ProtectedRoute roles={["admin"]}><AppLayout><AttendanceReports /></AppLayout></ProtectedRoute>} />
          <Route path="/admin/analytics" element={<ProtectedRoute roles={["admin"]}><AppLayout><Analytics /></AppLayout></ProtectedRoute>} />

          <Route path="/teacher/attendance" element={<ProtectedRoute roles={["teacher"]}><AppLayout><TeacherAttendance /></AppLayout></ProtectedRoute>} />
          <Route path="/teacher/discipline" element={<ProtectedRoute roles={["teacher"]}><AppLayout><TeacherDiscipline /></AppLayout></ProtectedRoute>} />

          <Route path="/security/gate" element={<ProtectedRoute roles={["security"]}><AppLayout><GateEntry /></AppLayout></ProtectedRoute>} />

          <Route path="/student/profile" element={<ProtectedRoute roles={["student"]}><AppLayout><StudentProfile /></AppLayout></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
