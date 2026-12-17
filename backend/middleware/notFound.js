const AppError = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(`Endpoint not found: ${req.method} ${req.originalUrl}`, 404, 'ROUTE_NOT_FOUND'));
}

module.exports = notFound;
