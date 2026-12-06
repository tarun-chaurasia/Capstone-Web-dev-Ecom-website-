const router = require('express').Router();
const { db } = require('../db');
const { toProduct, PRODUCT_SELECT } = require('../utils/mappers');
const AppError = require('../utils/AppError');
const { protect } = require('../middleware/auth');

router.use(protect);

const sendList = (userId, res) => {
  const rows = db
    .prepare(`${PRODUCT_SELECT} JOIN wishlist_items w ON w.product_id = p.id WHERE w.user_id = ? ORDER BY p.name`)
    .all(userId);
  res.json(rows.map(toProduct));
};

router.get('/', (req, res) => sendList(req.user.id, res));

// POST /api/wishlist/:productId  -> toggles (add if missing, remove if present)
router.post('/:productId', (req, res) => {
  if (!db.prepare('SELECT 1 FROM products WHERE id = ?').get(req.params.productId)) throw new AppError('Product not found', 404);
  const del = db.prepare('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?').run(req.user.id, req.params.productId);
  if (!del.changes) db.prepare('INSERT INTO wishlist_items (user_id, product_id) VALUES (?, ?)').run(req.user.id, req.params.productId);
  sendList(req.user.id, res);
});

router.delete('/:productId', (req, res) => {
  db.prepare('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?').run(req.user.id, req.params.productId);
  sendList(req.user.id, res);
});

module.exports = router;
