// Operational error with an HTTP status code, handled by errorHandler middleware
class AppError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
module.exports = AppError;
