/**
 * Role-based authorization middleware.
 * Must be placed AFTER `protect` middleware so `req.user` is populated.
 *
 * Spring Boot analogy:
 * Equivalent to @PreAuthorize("hasRole('ADMIN')") or hasAnyRole('ADMIN', 'ENGINEER').
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required before role authorization.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role '${req.user.role}' is not permitted to perform this action.`,
      });
    }

    next();
  };
};

module.exports = { authorize };
