function errorHandler(err, req, res, next) {
  console.error('[ERROR]', req.method, req.path, err.message || err);

  // PostgreSQL unique constraint violation
  if (err.code === '23505') {
    return res.status(409).json({ message: 'Record already exists', errorCode: 'DUPLICATE_ENTRY' });
  }
  // PostgreSQL foreign key violation
  if (err.code === '23503') {
    return res.status(400).json({ message: 'Referenced record does not exist', errorCode: 'INVALID_REFERENCE' });
  }
  // PostgreSQL check constraint violation
  if (err.code === '23514') {
    return res.status(400).json({ message: 'Invalid value for field', errorCode: 'CHECK_VIOLATION' });
  }

  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal server error';
  res.status(status).json({ message, errorCode: err.errorCode || 'SERVER_ERROR' });
}

module.exports = { errorHandler };
