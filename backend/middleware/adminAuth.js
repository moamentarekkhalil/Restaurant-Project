const AdminUser = require('../models/AdminUser');
const { verifyAdminToken } = require('../utils/authToken');
const { AppError } = require('../utils/apiResponse');

function requireRoleAuth(allowedRoles = ['PRIMARY_ADMIN', 'ADMIN']) {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization || '';
      if (!authHeader.startsWith('Bearer ')) {
        return next(new AppError('Authentication required. Please log in first.', 401));
      }

      const token = authHeader.slice(7).trim();
      const decoded = verifyAdminToken(token);
      if (!decoded || !decoded.sub) {
        return next(new AppError('Invalid or expired session token. Please log in again.', 401));
      }

      const user = await AdminUser.findById(decoded.sub);
      if (!user) {
        return next(new AppError('Account no longer exists.', 401));
      }

      if (user.status !== 'APPROVED') {
        return next(new AppError('Your account access is not approved. Contact an Admin.', 403));
      }

      if (!allowedRoles.includes(user.role)) {
        return next(new AppError('Forbidden: You do not have permission for this portal.', 403));
      }

      req.admin = user;
      req.staffUser = user;
      next();
    } catch (err) {
      next(err);
    }
  };
}

const requireAdminAuth = requireRoleAuth(['PRIMARY_ADMIN', 'ADMIN']);

function requirePrimaryAdmin(req, res, next) {
  if (!req.admin || req.admin.role !== 'PRIMARY_ADMIN') {
    return next(new AppError('Forbidden: Only the Primary Admin can manage Admin accounts.', 403));
  }
  next();
}

module.exports = {
  requireRoleAuth,
  requireAdminAuth,
  requirePrimaryAdmin
};
