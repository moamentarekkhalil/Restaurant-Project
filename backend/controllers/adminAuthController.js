const AdminUser = require('../models/AdminUser');
const { ApiResponse, AppError } = require('../utils/apiResponse');
const { hashPassword, verifyPassword, signAdminToken } = require('../utils/authToken');
const { SocketEvents } = require('../sockets/socketManager');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeAdmin(adminDoc) {
  return {
    _id: adminDoc._id,
    name: adminDoc.name,
    email: adminDoc.email,
    role: adminDoc.role,
    status: adminDoc.status,
    note: adminDoc.note || '',
    reviewedAt: adminDoc.reviewedAt,
    createdAt: adminDoc.createdAt
  };
}

function getRoleLabel(role) {
  if (role === 'CHEF') return 'Chef (Kitchen)';
  if (role === 'CASHIER') return 'Cashier';
  if (role === 'PRIMARY_ADMIN') return 'Primary Admin';
  return 'Admin';
}

async function handlePortalLogin(req, res, next, allowedRoles, portalName) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await AdminUser.findOne({ email: normalizedEmail }).select('+passwordHash');

    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (!allowedRoles.includes(user.role)) {
      throw new AppError(`Forbidden: This login portal is for ${portalName} accounts only.`, 403);
    }

    if (user.status === 'PENDING') {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_PENDING',
        message: 'Your access request is still pending approval by an Admin or Primary Admin.'
      });
    }

    if (user.status === 'REJECTED') {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_REJECTED',
        message: 'Your access request was rejected. Please contact the management.'
      });
    }

    const token = signAdminToken(user);
    return ApiResponse.success(res, {
      token,
      admin: sanitizeAdmin(user),
      user: sanitizeAdmin(user)
    }, `${portalName} login successful.`);
  } catch (err) {
    next(err);
  }
}

async function handlePortalRequestAccess(req, res, next, targetRole) {
  try {
    const { name, email, password, note } = req.body;
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');
    const cleanNote = String(note || '').trim();

    if (!cleanName || cleanName.length < 2) {
      throw new AppError('Full name (at least 2 characters) is required.', 400);
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (cleanPassword.length < 6) {
      throw new AppError('Password must be at least 6 characters long.', 400);
    }

    const roleLabel = getRoleLabel(targetRole);
    const existing = await AdminUser.findOne({ email: cleanEmail });

    if (existing) {
      if (existing.role !== targetRole) {
        throw new AppError(`This email is already registered under a different role (${getRoleLabel(existing.role)}). Use a different email.`, 409);
      }
      if (existing.status === 'APPROVED') {
        throw new AppError(`An approved ${roleLabel} account with this email already exists. Please log in.`, 409);
      }
      if (existing.status === 'PENDING') {
        throw new AppError('An access request for this email is already pending approval.', 409);
      }

      // Allow re-application if previously REJECTED
      existing.name = cleanName;
      existing.passwordHash = hashPassword(cleanPassword);
      existing.note = cleanNote;
      existing.status = 'PENDING';
      existing.reviewedBy = null;
      existing.reviewedAt = null;
      await existing.save();

      SocketEvents.emitAdminAccessUpdated({ type: 'RESUBMITTED', request: sanitizeAdmin(existing) });
      return ApiResponse.success(
        res,
        { request: sanitizeAdmin(existing) },
        `Your ${roleLabel} access request has been re-submitted for approval.`,
        201
      );
    }

    const newRequest = new AdminUser({
      name: cleanName,
      email: cleanEmail,
      passwordHash: hashPassword(cleanPassword),
      role: targetRole,
      status: 'PENDING',
      note: cleanNote
    });

    await newRequest.save();
    SocketEvents.emitAdminAccessUpdated({ type: 'NEW_REQUEST', request: sanitizeAdmin(newRequest) });

    const approverLabel = targetRole === 'ADMIN' ? 'Primary Admin' : 'Admin or Primary Admin';
    return ApiResponse.success(
      res,
      { request: sanitizeAdmin(newRequest) },
      `Access request submitted! Waiting for ${approverLabel} approval.`,
      201
    );
  } catch (err) {
    next(err);
  }
}

async function handlePortalCheckStatus(req, res, next, expectedRoles) {
  try {
    const cleanEmail = String(req.query.email || '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      throw new AppError('Please provide a valid email address.', 400);
    }

    const user = await AdminUser.findOne({ email: cleanEmail });
    if (!user || !expectedRoles.includes(user.role)) {
      return ApiResponse.success(res, { found: false }, 'No request found for this email in this portal.');
    }

    return ApiResponse.success(res, {
      found: true,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      reviewedAt: user.reviewedAt
    }, 'Request status retrieved.');
  } catch (err) {
    next(err);
  }
}

class AdminAuthController {
  // ---- Admin Portal Auth ----
  static login(req, res, next) {
    return handlePortalLogin(req, res, next, ['PRIMARY_ADMIN', 'ADMIN'], 'Admin');
  }

  static requestAccess(req, res, next) {
    return handlePortalRequestAccess(req, res, next, 'ADMIN');
  }

  static checkRequestStatus(req, res, next) {
    return handlePortalCheckStatus(req, res, next, ['PRIMARY_ADMIN', 'ADMIN']);
  }

  // ---- Kitchen (Chef) Portal Auth ----
  static kitchenLogin(req, res, next) {
    return handlePortalLogin(req, res, next, ['CHEF'], 'Kitchen Chef');
  }

  static kitchenRequestAccess(req, res, next) {
    return handlePortalRequestAccess(req, res, next, 'CHEF');
  }

  static kitchenCheckStatus(req, res, next) {
    return handlePortalCheckStatus(req, res, next, ['CHEF']);
  }

  // ---- Cashier Portal Auth ----
  static cashierLogin(req, res, next) {
    return handlePortalLogin(req, res, next, ['CASHIER'], 'Cashier');
  }

  static cashierRequestAccess(req, res, next) {
    return handlePortalRequestAccess(req, res, next, 'CASHIER');
  }

  static cashierCheckStatus(req, res, next) {
    return handlePortalCheckStatus(req, res, next, ['CASHIER']);
  }

  /**
   * GET /api/admin/auth/me (or kitchen/cashier /auth/me)
   */
  static async getMe(req, res) {
    const profile = sanitizeAdmin(req.admin || req.staffUser);
    return ApiResponse.success(res, { admin: profile, user: profile }, 'Current profile retrieved.');
  }

  /**
   * GET /api/admin/access-requests
   * PRIMARY_ADMIN sees all accounts (ADMIN, CHEF, CASHIER, PRIMARY_ADMIN).
   * Regular ADMIN sees CHEF and CASHIER requests/accounts so they can approve/manage kitchen & cashier staff.
   */
  static async listAccessRequests(req, res, next) {
    try {
      const isPrimary = req.admin.role === 'PRIMARY_ADMIN';
      const query = isPrimary ? {} : { role: { $in: ['CHEF', 'CASHIER'] } };

      const allUsers = await AdminUser.find(query).sort({ createdAt: -1 });
      const statusOrder = { PENDING: 0, APPROVED: 1, REJECTED: 2 };
      const sorted = allUsers
        .sort((a, b) => (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9))
        .map(sanitizeAdmin);

      return ApiResponse.success(res, {
        requests: sorted,
        pendingCount: sorted.filter(a => a.status === 'PENDING').length
      }, 'Access requests retrieved.');
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/admin/staff-accounts
   * Allows PRIMARY_ADMIN or ADMIN to directly create an approved CHEF or CASHIER account.
   */
  static async createStaffAccount(req, res, next) {
    try {
      const { name, email, password, role, note } = req.body;
      const cleanName = String(name || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cleanPassword = String(password || '');
      const cleanRole = String(role || '').trim().toUpperCase();
      const cleanNote = String(note || '').trim();

      if (!['CHEF', 'CASHIER'].includes(cleanRole)) {
        throw new AppError('Role must be CHEF or CASHIER.', 400);
      }
      if (!cleanName || cleanName.length < 2) {
        throw new AppError('Full name (at least 2 characters) is required.', 400);
      }
      if (!EMAIL_REGEX.test(cleanEmail)) {
        throw new AppError('Please provide a valid email address.', 400);
      }
      if (cleanPassword.length < 6) {
        throw new AppError('Password must be at least 6 characters long.', 400);
      }

      const existing = await AdminUser.findOne({ email: cleanEmail });
      if (existing) {
        throw new AppError('An account with this email already exists.', 409);
      }

      const staff = await AdminUser.create({
        name: cleanName,
        email: cleanEmail,
        passwordHash: hashPassword(cleanPassword),
        role: cleanRole,
        status: 'APPROVED',
        note: cleanNote,
        reviewedBy: req.admin._id,
        reviewedAt: new Date()
      });

      const sanitized = sanitizeAdmin(staff);
      SocketEvents.emitAdminAccessUpdated({ type: 'CREATED', request: sanitized });
      return ApiResponse.success(res, { account: sanitized }, `${getRoleLabel(cleanRole)} account created and approved.`, 201);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/admin/access-requests/:adminId/approve
   * PRIMARY_ADMIN can approve ADMIN, CHEF, CASHIER.
   * ADMIN can approve CHEF and CASHIER.
   */
  static async approveRequest(req, res, next) {
    try {
      const { adminId } = req.params;
      const target = await AdminUser.findById(adminId);
      if (!target) {
        throw new AppError('Access request not found.', 404);
      }
      if (target.role === 'PRIMARY_ADMIN') {
        throw new AppError('Primary Admin is already approved.', 400);
      }
      if (target.role === 'ADMIN' && req.admin.role !== 'PRIMARY_ADMIN') {
        throw new AppError('Forbidden: Only the Primary Admin can approve Admin accounts.', 403);
      }

      target.status = 'APPROVED';
      target.reviewedBy = req.admin._id;
      target.reviewedAt = new Date();
      await target.save();

      const sanitized = sanitizeAdmin(target);
      SocketEvents.emitAdminAccessUpdated({ type: 'APPROVED', request: sanitized });
      return ApiResponse.success(res, { admin: sanitized }, `${getRoleLabel(target.role)} access approved for ${target.email}.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/admin/access-requests/:adminId/reject
   */
  static async rejectRequest(req, res, next) {
    try {
      const { adminId } = req.params;
      const target = await AdminUser.findById(adminId);
      if (!target) {
        throw new AppError('Access request not found.', 404);
      }
      if (target.role === 'PRIMARY_ADMIN') {
        throw new AppError('Cannot reject the Primary Admin.', 400);
      }
      if (target.role === 'ADMIN' && req.admin.role !== 'PRIMARY_ADMIN') {
        throw new AppError('Forbidden: Only the Primary Admin can reject Admin accounts.', 403);
      }

      target.status = 'REJECTED';
      target.reviewedBy = req.admin._id;
      target.reviewedAt = new Date();
      await target.save();

      const sanitized = sanitizeAdmin(target);
      SocketEvents.emitAdminAccessUpdated({ type: 'REJECTED', request: sanitized });
      return ApiResponse.success(res, { admin: sanitized }, `${getRoleLabel(target.role)} access rejected for ${target.email}.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/admin/access-requests/:adminId
   */
  static async deleteAdminUser(req, res, next) {
    try {
      const { adminId } = req.params;
      const target = await AdminUser.findById(adminId);
      if (!target) {
        throw new AppError('Account not found.', 404);
      }
      if (target.role === 'PRIMARY_ADMIN' || target._id.toString() === req.admin._id.toString()) {
        throw new AppError('Cannot delete the Primary Admin or your own account.', 400);
      }
      if (target.role === 'ADMIN' && req.admin.role !== 'PRIMARY_ADMIN') {
        throw new AppError('Forbidden: Only the Primary Admin can remove Admin accounts.', 403);
      }

      await AdminUser.findByIdAndDelete(adminId);
      SocketEvents.emitAdminAccessUpdated({ type: 'DELETED', adminId });
      return ApiResponse.success(res, { deletedId: adminId }, `Account "${target.email}" removed.`);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AdminAuthController;
