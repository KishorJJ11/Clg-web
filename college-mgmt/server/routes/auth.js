const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { ROLES } = require("../config/constants");
const { asyncHandler, AppError } = require("../middleware/errorHandler");

const router = express.Router();

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const username = typeof req.body.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const role = typeof req.body.role === "string" ? req.body.role.trim().toLowerCase() : "";

    if (!username || !password || !role) {
      throw new AppError("Username, password, and role are required", 400);
    }

    if (!ROLES.includes(role)) {
      throw new AppError("Invalid role selected", 400);
    }

    const queryUsername = role === "student" ? username.toUpperCase() : username;
    const user = await User.findOne({ username: queryUsername, role }).select("+passwordHash");

    if (!user) {
      throw new AppError("Invalid username, password, or role", 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError("Invalid username, password, or role", 401);
    }

    req.session.userId = user._id.toString();
    req.session.role = user.role;
    req.session.name = user.name;
    req.session.regNo = user.regNo || null;

    res.json({
      success: true,
      user: {
        id: user._id.toString(),
        username: user.username,
        role: user.role,
        name: user.name,
        regNo: user.regNo || null,
      },
    });
  })
);

router.post("/logout", (req, res, next) => {
  if (!req.session) {
    return res.json({ message: "Logged out" });
  }
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out successfully" });
  });
});

router.get(
  "/me",
  asyncHandler(async (req, res) => {
    if (!req.session || !req.session.userId) {
      throw new AppError("Not authenticated", 401);
    }

    const user = await User.findById(req.session.userId);
    if (!user) {
      req.session.destroy(() => {});
      throw new AppError("Session expired. Please log in again.", 401);
    }

    res.json({
      id: user._id.toString(),
      username: user.username,
      role: user.role,
      name: user.name,
      regNo: user.regNo || null,
    });
  })
);

module.exports = router;
