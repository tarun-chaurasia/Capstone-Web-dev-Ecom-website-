const jwt = require('jsonwebtoken');
const { db } = require('../db');
const { toUser } = require('../utils/mappers');
const AppError = require('../utils/AppError');

// Authentication: verifies the JWT sent as "Authorization: Bearer <token>"
exports.protect = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.split(' ')[1] : null;
  if (!token) return next(new AppError('Please login to continue', 401));

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (e) {
    return next(new AppError('Session expired, please login again', 401));
  }
  const user = toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.id));
  if (!user) return next(new AppError('User no longer exists', 401));
  req.user = user;
  next();
};

// Authorization: role-based access control
exports.adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  next(new AppError('Admin access required', 403));
};
