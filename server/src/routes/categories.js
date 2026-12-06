const router = require('express').Router();
const { db } = require('../db');
const { toCategory } = require('../utils/mappers');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../utils/validate');
const { protect, adminOnly } = require('../middleware/auth');

const rules = { name: { required: true, minLen: 2, maxLen: 40, label: 'Category name' } };
const get = (id) => toCategory(db.prepare('SELECT * FROM categories WHERE id = ?').get(id));

router.get('/', (req, res) => res.json(db.prepare('SELECT * FROM categories ORDER BY name COLLATE NOCASE').all().map(toCategory)));

router.post(
  '/',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    validate(req.body, rules);
    const info = db.prepare('INSERT INTO categories (name, emoji) VALUES (?, ?)').run(req.body.name.trim(), req.body.emoji || '🛍️');
    res.status(201).json(get(info.lastInsertRowid));
  })
);

router.put(
  '/:id',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    validate(req.body, rules);
    const info = db.prepare('UPDATE categories SET name = ?, emoji = ? WHERE id = ?').run(req.body.name.trim(), req.body.emoji || '🛍️', req.params.id);
    if (!info.changes) throw new AppError('Category not found', 404);
    res.json(get(req.params.id));
  })
);

router.delete(
  '/:id',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    if (db.prepare('SELECT 1 FROM products WHERE category_id = ?').get(req.params.id))
      throw new AppError('Cannot delete: products exist in this category', 400);
    const info = db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
    if (!info.changes) throw new AppError('Category not found', 404);
    res.json({ message: 'Category deleted' });
  })
);

module.exports = router;
