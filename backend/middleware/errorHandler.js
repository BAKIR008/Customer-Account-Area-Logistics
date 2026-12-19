const { ZodError } = require('zod');
const AppError = require('../utils/AppError');

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    const body = {
      success: false,
      message: err.message,
      error: { code: err.code },
    };
    if (err.details !== undefined) {
      body.error.details = err.details;
    }
    return res.status(err.statusCode).json(body);
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'root',
      message: issue.message,
    }));
    return res.status(400).json({
      success: false,
      message: details[0]?.message || 'Validation failed',
      error: {
        code: 'VALIDATION_ERROR',
        details,
      },
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload',
      error: { code: 'INVALID_JSON' },
    });
  }

  if (
    err?.code === 'ERR_SQLITE_ERROR' ||
    String(err?.code || '').startsWith('SQLITE_CONSTRAINT') ||
    String(err?.message || '').includes('UNIQUE constraint failed')
  ) {
    return res.status(409).json({
      success: false,
      message: 'A record with this unique value already exists',
      error: { code: 'DUPLICATE_CONFLICT' },
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled API error:', err);
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: { code: 'INTERNAL_SERVER_ERROR' },
  });
}

module.exports = errorHandler;
