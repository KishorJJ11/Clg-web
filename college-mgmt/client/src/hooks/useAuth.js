import { useState, useEffect, useCallback } from "react";
import * as MOCK from "../mockData";

// Simple local storage persistence
const _ls = {
  get: (k) => JSON.parse(localStorage.getItem(`jce_${k}`) || "null"),
  set: (k, v) => localStorage.setItem(`jce_${k}`, JSON.stringify(v)),
  remove: (k) => localStorage.removeItem(`jce_${k}`),
};

// Initialize app with mock data if not already present
if (!_ls.get("students")) _ls.set("students", MOCK.MOCK_STUDENTS);
if (!_ls.get("attendance")) _ls.set("attendance", MOCK.MOCK_ATTENDANCE);
if (!_ls.get("discipline")) _ls.set("discipline", MOCK.MOCK_DISCIPLINE);
if (!_ls.get("gate_entries")) _ls.set("gate_entries", MOCK.MOCK_GATE_ENTRIES);

// Mock API that mimics Axios
const api = {
  get: async (url, config = {}) => {
    // console.log("MOCK GET:", url);
    await new Promise(r => setTimeout(r, 400)); // Simulating network lag

    if (url === "/auth/me") {
      const user = _ls.get("current_user");
      if (!user) throw { response: { status: 401 } };
      return { data: user };
    }

    if (url === "/dashboard") {
      const students = _ls.get("students");
      const flags = _ls.get("discipline");
      const attendance = _ls.get("attendance");
      
      // Calculate today's stats from flattened attendance
      const today = new Date().toISOString().split("T")[0];
      const todayAtten = attendance.filter(a => a.date === today);
      
      return {
        data: {
          totalStudents: students.length,
          todayAttendancePercentage: Math.round((todayAtten.length / (students.length || 1)) * 100),
          todayPresentCount: todayAtten.filter(a => a.status === "present").length,
          todayAbsentCount: todayAtten.filter(a => a.status === "absent").length,
          todayDisciplineFlags: flags.filter(f => f.timestamp?.startsWith(today)).length,
          totalDisciplineFlags: flags.length,
          recentFlags: flags.slice(0, 5),
        }
      };
    }

    if (url === "/students") {
      let data = _ls.get("students");
      const { params } = config;
      if (params?.search) data = data.filter(s => s.name.toLowerCase().includes(params.search.toLowerCase()));
      if (params?.department) data = data.filter(s => s.department === params.department);
      if (params?.year) data = data.filter(s => s.year === params.year);
      return { data };
    }

    if (url.startsWith("/students/")) {
      const regNo = url.split("/")[2];
      const student = _ls.get("students").find(s => s.regNo === regNo);
      if (!student) throw { response: { status: 404 } };
      const flags = _ls.get("discipline").filter(f => (f.reg_no || f.regNo) === regNo);
      const atten = _ls.get("attendance").filter(a => (a.regNo || a.reg_no) === regNo);
      return {
        data: {
          student,
          attendancePercentage: Math.round((atten.filter(a => a.status === "present").length / (atten.length || 1)) * 100),
          attendanceRecords: atten,
          disciplineFlags: flags,
        }
      };
    }

    if (url === "/attendance") return { data: _ls.get("attendance") };
    if (url === "/discipline") return { data: _ls.get("discipline") };

    if (url === "/analytics/departments") {
      const students = _ls.get("students");
      const flags = _ls.get("discipline");
      const attendance = _ls.get("attendance");
      const DEPTS = ["CSE", "ECE", "Mechanical", "Civil", "IT", "EEE", "AIDS"];
      
      const stats = DEPTS.map(d => {
        const deptStudents = students.filter(s => s.department === d);
        const deptFlags = flags.filter(f => deptStudents.some(s => s.regNo === (f.regNo || f.reg_no)));
        const deptAtten = attendance.filter(a => deptStudents.some(s => s.regNo === (a.regNo || a.reg_no)));
        
        return {
          department: d,
          totalStudents: deptStudents.length,
          attendancePercentage: deptStudents.length > 0 ? Math.round((deptAtten.filter(a => a.status === "present").length / (deptAtten.length || 1)) * 100) : 0,
          disciplineFlagCount: deptFlags.length
        };
      });
      return { data: stats };
    }

    throw { response: { status: 404 } };
  },

  post: async (url, data) => {
    // console.log("MOCK POST:", url, data);
    await new Promise(r => setTimeout(r, 600));

    if (url === "/auth/login") {
      const { username, password, role } = data;
      const user = MOCK.MOCK_USERS.find(u => (u.username === username || u.regNo === username) && u.password === password && u.role === role);
      if (!user) throw { response: { status: 401 } };
      _ls.set("current_user", user);
      return { data: { user } };
    }

    if (url === "/auth/logout") {
      _ls.remove("current_user");
      return { data: { success: true } };
    }

    if (url === "/students") {
      const current = _ls.get("students");
      _ls.set("students", [data, ...current]);
      return { data };
    }

    if (url === "/attendance") {
      // Handle the array of records sent from TeacherAttendance
      const current = _ls.get("attendance");
      const newRecords = (data.records || []).map(r => ({
        id: Math.random().toString(36).substr(2, 9),
        regNo: r.regNo,
        status: r.status,
        date: data.date,
        hour: data.hour,
        department: data.department
      }));
      _ls.set("attendance", [...newRecords, ...current]);
      return { data: { success: true } };
    }

    if (url === "/discipline") {
      const current = _ls.get("discipline");
      const newFlag = {
        ...data,
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toISOString()
      };
      _ls.set("discipline", [newFlag, ...current]);
      return { data: newFlag };
    }

    throw { response: { status: 404 } };
  },

  put: async (url, data) => {
    if (url.startsWith("/students/")) {
      const regNo = url.split("/")[2];
      const current = _ls.get("students").map(s => s.regNo === regNo ? { ...s, ...data } : s);
      _ls.set("students", current);
      return { data };
    }
    throw { response: { status: 404 } };
  },

  delete: async (url) => {
    if (url.startsWith("/students/")) {
      const regNo = url.split("/")[2];
      const current = _ls.get("students").filter(s => s.regNo !== regNo);
      _ls.set("students", current);
      return { data: { success: true } };
    }
  }
};

export function useAuth() {
  const [user, setUser] = useState(undefined); // undefined = loading, null = not logged in
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/auth/me")
      .then((res) => setUser(res.data))
      .catch((err) => {
        // console.error("Me error", err);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (username, password, role) => {
    const res = await api.post("/auth/login", { username, password, role });
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    await api.post("/auth/logout");
    setUser(null);
  }, []);

  return { user, loading, login, logout };
}

export { api };

