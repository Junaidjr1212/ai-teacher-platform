import logger from '../utils/logger.js';

export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
        error: 'UNAUTHORIZED'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn(`Access denied: User ${req.user.userId} with role ${req.user.role} attempted to access resource requiring ${allowedRoles.join(', ')}`);
      
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource',
        error: 'FORBIDDEN'
      });
    }

    next();
  };
};

export const requireAdmin = requireRole('admin');
export const requireTeacher = requireRole('teacher', 'admin');
export const requireStudent = requireRole('student', 'teacher', 'admin');

export const requireOwnershipOrRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
        error: 'UNAUTHORIZED'
      });
    }

    const userId = req.params.userId || req.params.id;
    const isOwner = userId === req.user.userId;
    const hasRole = allowedRoles.includes(req.user.role);

    if (!isOwner && !hasRole) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource',
        error: 'FORBIDDEN'
      });
    }

    next();
  };
};

export default { requireRole, requireAdmin, requireTeacher, requireStudent, requireOwnershipOrRole };
