import { useState, useEffect, useCallback } from "react";
import axios from "axios";

const api = axios.create({ baseURL: "/api", withCredentials: true });

export function useAuth() {
  const [user, setUser] = useState(undefined); // undefined = loading, null = not logged in
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/auth/me")
      .then((res) => setUser(res.data))
      .catch(() => setUser(null))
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
