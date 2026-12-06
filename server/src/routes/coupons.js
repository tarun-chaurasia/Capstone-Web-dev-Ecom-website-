const router = require('express').Router();
const { db } = require('../db');
const { toCoupon } = require('../utils/mappers');
const calcDiscount = require('../utils/coupon');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../utils/validate');
const { protect, adminOnly } = require('../middleware/auth');

const get = (id) => toCoupon(db.prepare('SELECT * FROM coupons WHERE id = ?').get(id));

// POST /api/coupons/validate { code, subtotal }
router.post(
  '/validate',
  protect,
  asyncHandler(async (req, res) => {
    validate(req.body, { code: { required: true, label: 'Coupon code' }, subtotal: { required: true, type: 'number', min: 0, label: 'Subtotal' } });
    const c = db.prepare('SELECT * FROM coupons WHERE code = ?').get(req.body.code.trim().toUpperCase());
    if (!c) throw new AppError('Invalid coupon code', 404);
    let discount;
    try { discount = calcDiscount(c, Number(req.body.subtotal)); } catch (e) { throw new AppError(e.message, 400); }
    res.json({ code: c.code, discount });
  })
);

// ---- admin CRUD ----
router.get('/', protect, adminOnly, (req, res) => res.json(db.prepare('SELECT * FROM coupons ORDER BY id DESC').all().map(toCoupon)));

router.post(
  '/',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    validate(req.body, {
      code: { required: true, minLen: 3, maxLen: 20, label: 'Code' },
      value: { required: true, type: 'number', min: 1, label: 'Value' },
    });
    const type = req.body.type === 'flat' ? 'flat' : 'percent';
    if (type === 'percent' && Number(req.body.value) > 100) throw new AppError('Percent cannot exceed 100', 400);
    const info = db
      .prepare('INSERT INTO coupons (code, type, value, min_order, max_discount, expires_at) VALUES (?,?,?,?,?,?)')
      .run(req.body.code.trim().toUpperCase(), type, Number(req.body.value), Number(req.body.minOrder) || 0, Number(req.body.maxDiscount) || 0, req.body.expiresAt || null);
    res.status(201).json(get(info.lastInsertRowid));
  })
);

router.put(
  '/:id',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    const c = db.prepare('SELECT * FROM coupons WHERE id = ?').get(req.params.id);
    if (!c) throw new AppError('Coupon not found', 404);
    const b = req.body;
    db.prepare('UPDATE coupons SET type=?, value=?, min_order=?, max_discount=?, expires_at=?, active=? WHERE id=?').run(
      b.type || c.type,
      b.value !== undefined ? Number(b.value) : c.value,
      b.minOrder !== undefined ? Number(b.minOrder) : c.min_order,
      b.maxDiscount !== undefined ? Number(b.maxDiscount) : c.max_discount,
      b.expiresAt !== undefined ? b.expiresAt || null : c.expires_at,
      b.active !== undefined ? (b.active ? 1 : 0) : c.active,
      c.id
    );
    res.json(get(c.id));
  })
);

router.delete(
  '/:id',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    const info = db.prepare('DELETE FROM coupons WHERE id = ?').run(req.params.id);
    if (!info.changes) throw new AppError('Coupon not found', 404);
    res.json({ message: 'Coupon deleted' });
  })
);

module.exports = router;
