const router = require('express').Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { toUser } = require('../utils/mappers');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../utils/validate');
const { protect } = require('../middleware/auth');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const publicUser = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role, address: u.address });

// POST /api/auth/register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    validate(req.body, {
      name: { required: true, minLen: 2, maxLen: 60, label: 'Name' },
      email: { required: true, type: 'email', label: 'Email' },
      password: { required: true, minLen: 6, label: 'Password' },
    });
    const email = req.body.email.trim().toLowerCase();
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) throw new AppError('Email already registered', 409);
    const hash = await bcrypt.hash(req.body.password, 10);
    // role is never taken from the request body -> nobody can self-register as admin
    const info = db.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)').run(req.body.name.trim(), email, hash);
    const user = toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid));
    res.status(201).json({ token: sign(user.id), user: publicUser(user) });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    validate(req.body, {
      email: { required: true, type: 'email', label: 'Email' },
      password: { required: true, label: 'Password' },
    });
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(req.body.email.trim().toLowerCase());
    if (!row || !(await bcrypt.compare(req.body.password, row.password))) throw new AppError('Invalid email or password', 401);
    const user = toUser(row);
    res.json({ token: sign(user.id), user: publicUser(user) });
  })
);

// GET /api/auth/me
router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

// PUT /api/auth/profile  (name + default shipping address)
router.put(
  '/profile',
  protect,
  asyncHandler(async (req, res) => {
    validate(req.body, { name: { minLen: 2, maxLen: 60, label: 'Name' } });
    const name = req.body.name ? req.body.name.trim() : req.user.name;
    const address = req.body.address ? JSON.stringify(req.body.address) : req.user.address ? JSON.stringify(req.user.address) : null;
    db.prepare('UPDATE users SET name = ?, address = ? WHERE id = ?').run(name, address, req.user.id);
    res.json({ user: publicUser(toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id))) });
  })
);

module.exports = router;
