const router = require('express').Router();
const { db } = require('../db');
const { toProduct, PRODUCT_SELECT } = require('../utils/mappers');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { protect } = require('../middleware/auth');

router.use(protect);

const sendCart = (userId, res) => {
  const rows = db
    .prepare(
      `SELECT ci.qty AS cart_qty, p.*, c.name AS cat_name, c.emoji AS cat_emoji
       FROM cart_items ci JOIN products p ON p.id = ci.product_id LEFT JOIN categories c ON c.id = p.category_id
       WHERE ci.user_id = ? ORDER BY p.name`
    )
    .all(userId);
  res.json(rows.map((r) => ({ product: toProduct(r), qty: r.cart_qty })));
};

const findProduct = (id) => db.prepare('SELECT id, stock FROM products WHERE id = ?').get(id);

router.get('/', (req, res) => sendCart(req.user.id, res));

// POST /api/cart  { productId, qty }  -> adds (or increases) item
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const qty = Math.max(parseInt(req.body.qty) || 1, 1);
    const product = findProduct(req.body.productId);
    if (!product) throw new AppError('Product not found', 404);
    if (product.stock < 1) throw new AppError('Product is out of stock', 400);

    const item = db.prepare('SELECT qty FROM cart_items WHERE user_id = ? AND product_id = ?').get(req.user.id, product.id);
    const newQty = (item ? item.qty : 0) + qty;
    if (newQty > product.stock) throw new AppError(`Only ${product.stock} unit(s) available`, 400);
    db.prepare(
      `INSERT INTO cart_items (user_id, product_id, qty) VALUES (?,?,?)
       ON CONFLICT(user_id, product_id) DO UPDATE SET qty = excluded.qty`
    ).run(req.user.id, product.id, newQty);
    sendCart(req.user.id, res);
  })
);

// PUT /api/cart/:productId { qty } -> sets exact quantity
router.put(
  '/:productId',
  asyncHandler(async (req, res) => {
    const qty = parseInt(req.body.qty);
    if (!qty || qty < 1) throw new AppError('Quantity must be at least 1', 400);
    const product = findProduct(req.params.productId);
    if (!product) throw new AppError('Product not found', 404);
    if (qty > product.stock) throw new AppError(`Only ${product.stock} unit(s) available`, 400);
    const info = db.prepare('UPDATE cart_items SET qty = ? WHERE user_id = ? AND product_id = ?').run(qty, req.user.id, product.id);
    if (!info.changes) throw new AppError('Item not in cart', 404);
    sendCart(req.user.id, res);
  })
);

router.delete('/:productId', (req, res) => {
  db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(req.user.id, req.params.productId);
  sendCart(req.user.id, res);
});

router.delete('/', (req, res) => {
  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
  res.json([]);
});

module.exports = router;
