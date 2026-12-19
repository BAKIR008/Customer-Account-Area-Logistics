const { verifyToken } = require('../utils/jwt');
const UserModel = require('../models/User.model');
const AppError = require('../utils/AppError');

async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED'));
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    return next(new AppError('Your session has expired. Please sign in again.', 401, 'INVALID_TOKEN'));
  }

  const user = await UserModel.findById(decoded.sub);
  if (!user) {
    return next(new AppError('User account not found.', 401, 'UNAUTHORIZED'));
  }

  req.user = user;
  return next();
}

module.exports = authenticate;
