import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/+$/, "")
  : "/api";

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

export function getApiError(err, fallback = "Something went wrong. Please try again.") {
  if (err?.response?.data?.error) return err.response.data.error;
  if (err?.code === "ECONNABORTED") return "Request timed out. Please check if the server is running.";
  if (!err?.response) return "Cannot reach the server. Please make sure the backend is running.";
  return fallback;
}
