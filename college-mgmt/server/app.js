const express = require("express");
const cors = require("cors");
const session = require("express-session");
const mongoose = require("mongoose");

const authRouter = require("./routes/auth");
const studentsRouter = require("./routes/students");
const attendanceRouter = require("./routes/attendance");
const disciplineRouter = require("./routes/discipline");
const dashboardRouter = require("./routes/dashboard");
const analyticsRouter = require("./routes/analytics");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));

  if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  app.use(
    session({
      secret: process.env.SESSION_SECRET || "college-mgmt-dev-secret-change-in-prod",
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 24 * 60 * 60 * 1000,
      },
    })
  );

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    const states = ["disconnected", "connected", "connecting", "disconnecting"];
    const dbState = states[mongoose.connection.readyState] || "unknown";
    const ok = mongoose.connection.readyState === 1;
    res.status(ok ? 200 : 503).json({
      status: ok ? "ok" : "degraded",
      database: dbState,
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/students", studentsRouter);
  app.use("/api/attendance", attendanceRouter);
  app.use("/api/discipline", disciplineRouter);
  app.use("/api/dashboard", dashboardRouter);
  app.use("/api/analytics", analyticsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
