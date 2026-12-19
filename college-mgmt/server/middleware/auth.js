function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: "Authentication required. Please log in." });
  }
  next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({ error: "Authentication required. Please log in." });
    }
    if (!allowedRoles.includes(req.session.role)) {
      return res.status(403).json({
        error: "You do not have permission to access this resource.",
      });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
