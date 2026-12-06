exports.notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

exports.errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Server error';

  if (/UNIQUE constraint failed/i.test(message)) {
    status = 409;
    message = `${message.split('.').pop()} already exists`;
  } else if (/constraint failed/i.test(message)) {
    status = 400;
    message = 'Invalid data (database constraint failed)';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  }
  if (status === 500) console.error(err);
  res.status(status).json({ message });
};
