const UserModel = require('../models/User.model');
const { hashPassword, comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const { sendSuccess } = require('../utils/apiResponse');
const { DEMO_EMAIL, DEMO_PASSWORD } = require('../config/seed');
const AppError = require('../utils/AppError');

async function register(req, res) {
  const normalizedEmail = req.body.email.trim().toLowerCase();
  const existing = await UserModel.findAuthRecordByEmail(normalizedEmail);
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await hashPassword(req.body.password);
  const user = await UserModel.create({
    ...req.body,
    email: normalizedEmail,
    passwordHash,
  });

  const token = signToken({ sub: user.id, email: user.email });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account created successfully',
    data: { user, token },
  });
}

async function login(req, res) {
  const authRecord = await UserModel.findAuthRecordByEmail(req.body.email);
  if (!authRecord) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await comparePassword(req.body.password, authRecord.password_hash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const user = UserModel.formatUserRow(authRecord);
  const token = signToken({ sub: user.id, email: user.email });
  return sendSuccess(res, {
    message: 'Signed in successfully',
    data: { user, token },
  });
}

async function demoLogin(req, res) {
  const authRecord = await UserModel.findAuthRecordByEmail(DEMO_EMAIL);
  if (!authRecord) {
    throw new AppError('Demo account is unavailable', 404, 'DEMO_UNAVAILABLE');
  }
  const user = UserModel.formatUserRow(authRecord);
  const token = signToken({ sub: user.id, email: user.email });
  return sendSuccess(res, {
    message: 'Signed in to demo portal account',
    data: { user, token, demoEmail: DEMO_EMAIL, demoPasswordHint: DEMO_PASSWORD },
  });
}

async function me(req, res) {
  return sendSuccess(res, {
    message: 'Profile fetched',
    data: { user: req.user },
  });
}

async function updateProfile(req, res) {
  const updated = await UserModel.updateProfile(req.user.id, req.body);
  if (!updated) {
    throw new AppError('User account not found', 404, 'USER_NOT_FOUND');
  }
  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data: { user: updated },
  });
}

async function changePassword(req, res) {
  const authRecord = await UserModel.findAuthRecordById(req.user.id);
  if (!authRecord) {
    throw new AppError('User account not found', 404, 'USER_NOT_FOUND');
  }

  const matches = await comparePassword(req.body.currentPassword, authRecord.password_hash);
  if (!matches) {
    throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
  }

  const newHash = await hashPassword(req.body.newPassword);
  await UserModel.updatePassword(req.user.id, newHash);

  return sendSuccess(res, {
    message: 'Password updated successfully',
    data: null,
  });
}

async function logout(req, res) {
  return sendSuccess(res, {
    message: 'Signed out successfully',
    data: null,
  });
}

module.exports = {
  register,
  login,
  demoLogin,
  me,
  updateProfile,
  changePassword,
  logout,
};
