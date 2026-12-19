const mongoose = require('mongoose');

/**
 * Custom error class carrying an explicit HTTP status code.
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Handles requests to undefined API routes (404).
 */
const notFound = (req, res, next) => {
  next(new AppError(`API endpoint not found: ${req.method} ${req.originalUrl}`, 404));
};

/**
 * Centralized Express error-handling middleware.
 *
 * Spring Boot analogy:
 * Equivalent to a global @RestControllerAdvice class with @ExceptionHandler methods.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = null;

  // Invalid MongoDB ObjectId (e.g., GET /api/servers/not-an-id)
  if (err.name === 'CastError' || err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid identifier format for field '${err.path}'.`;
  }

  // Mongoose duplicate key error (unique index violation)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    const duplicateValue = err.keyValue ? err.keyValue[duplicateField] : '';
    message = `A record with ${duplicateField} '${duplicateValue}' already exists.`;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    details = Object.values(err.errors).map((e) => e.message);
    message = details.join('. ');
  }

  // Invalid JSON body sent by client
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload in request body.';
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired.';
  }

  if (process.env.NODE_ENV !== 'production' && statusCode >= 500) {
    console.error('[ERROR]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { errors: details } : {}),
    ...(process.env.NODE_ENV === 'development' && statusCode >= 500 ? { stack: err.stack } : {}),
  });
};

module.exports = {
  AppError,
  notFound,
  errorHandler,
};
