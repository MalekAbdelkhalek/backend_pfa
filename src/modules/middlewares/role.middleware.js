export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user?.roles) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (!allowedRoles.some(role => req.user.roles.includes(role))) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }

    next();
  };
};