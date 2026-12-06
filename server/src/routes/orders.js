const router = require('express').Router();
const { db, tx } = require('../db');
const { toOrders, ORDER_SELECT } = require('../utils/mappers');
const calcDiscount = require('../utils/coupon');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../utils/validate');
const { protect, adminOnly } = require('../middleware/auth');

const STATUSES = ['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
const FREE_SHIPPING_ABOVE = 999;
const SHIPPING_FEE = 49;

router.use(protect);

const loadOrder = (id) => toOrders(db.prepare(`${ORDER_SELECT} WHERE o.id = ?`).all(id))[0];

function restoreStock(orderId) {
  const items = db.prepare('SELECT product_id, qty FROM order_items WHERE order_id = ?').all(orderId);
  for (const i of items)
    if (i.product_id) db.prepare('UPDATE products SET stock = stock + ?, sold = MAX(sold - ?, 0) WHERE id = ?').run(i.qty, i.qty, i.product_id);
}

function setStatus(orderId, status) {
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, orderId);
  db.prepare('INSERT INTO order_status_history (order_id, status) VALUES (?, ?)').run(orderId, status);
}

// POST /api/orders  -> creates an order from the user's cart (all-or-nothing transaction)
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { shippingAddress = {}, paymentMethod = 'COD', couponCode } = req.body;
    validate(shippingAddress, {
      fullName: { required: true, minLen: 2, label: 'Full name' },
      phone: { required: true, label: 'Phone' },
      line1: { required: true, minLen: 5, label: 'Address' },
      city: { required: true, label: 'City' },
      state: { required: true, label: 'State' },
      pincode: { required: true, label: 'Pincode' },
    });
    if (!/^[6-9]\d{9}$/.test(String(shippingAddress.phone))) throw new AppError('Enter a valid 10-digit phone number', 400);
    if (!/^\d{6}$/.test(String(shippingAddress.pincode))) throw new AppError('Pincode must be 6 digits', 400);
    if (!['COD', 'UPI', 'CARD'].includes(paymentMethod)) throw new AppError('Invalid payment method', 400);

    const orderId = tx(() => {
      const cart = db
        .prepare('SELECT ci.qty, p.id, p.name, p.image, p.price FROM cart_items ci JOIN products p ON p.id = ci.product_id WHERE ci.user_id = ?')
        .all(req.user.id);
      if (!cart.length) throw new AppError('Your cart is empty', 400);

      // reserve stock: the WHERE stock >= qty makes this safe against overselling
      for (const i of cart) {
        const r = db.prepare('UPDATE products SET stock = stock - ?, sold = sold + ? WHERE id = ? AND stock >= ?').run(i.qty, i.qty, i.id, i.qty);
        if (!r.changes) throw new AppError(`"${i.name}" does not have enough stock`, 400);
      }

      const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
      let discount = 0;
      let appliedCode = null;
      if (couponCode) {
        const c = db.prepare('SELECT * FROM coupons WHERE code = ?').get(String(couponCode).toUpperCase());
        if (!c) throw new AppError('Invalid coupon code', 400);
        try { discount = calcDiscount(c, subtotal); } catch (e) { throw new AppError(e.message, 400); }
        appliedCode = c.code;
      }
      const shipping = subtotal - discount >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
      const total = subtotal - discount + shipping;

      const info = db
        .prepare(
          `INSERT INTO orders (user_id, shipping_address, payment_method, payment_status, subtotal, discount, coupon_code, shipping, total)
           VALUES (?,?,?,?,?,?,?,?,?)`
        )
        .run(req.user.id, JSON.stringify(shippingAddress), paymentMethod, paymentMethod === 'COD' ? 'Pending' : 'Paid', subtotal, discount, appliedCode, shipping, total);
      const id = info.lastInsertRowid;
      for (const i of cart)
        db.prepare('INSERT INTO order_items (order_id, product_id, name, image, price, qty) VALUES (?,?,?,?,?,?)').run(id, i.id, i.name, i.image, i.price, i.qty);
      db.prepare('INSERT INTO order_status_history (order_id, status) VALUES (?, ?)').run(id, 'Placed');
      db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
      db.prepare('UPDATE users SET address = ? WHERE id = ?').run(JSON.stringify(shippingAddress), req.user.id); // remember address
      return id;
    });
    res.status(201).json(loadOrder(orderId));
  })
);

// GET /api/orders/mine
router.get('/mine', (req, res) => res.json(toOrders(db.prepare(`${ORDER_SELECT} WHERE o.user_id = ? ORDER BY o.id DESC`).all(req.user.id))));

// ---------- admin ----------
// GET /api/orders  (all orders, optional ?status=)
router.get('/', adminOnly, (req, res) => {
  const rows = req.query.status
    ? db.prepare(`${ORDER_SELECT} WHERE o.status = ? ORDER BY o.id DESC`).all(req.query.status)
    : db.prepare(`${ORDER_SELECT} ORDER BY o.id DESC`).all();
  res.json(toOrders(rows));
});

// PUT /api/orders/:id/status { status }
router.put(
  '/:id/status',
  adminOnly,
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!STATUSES.includes(status)) throw new AppError('Invalid status', 400);
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) throw new AppError('Order not found', 404);
    if (order.status === 'Cancelled' || order.status === 'Delivered') throw new AppError(`Order is already ${order.status}`, 400);
    tx(() => {
      if (status === 'Cancelled') restoreStock(order.id);
      setStatus(order.id, status);
      if (status === 'Delivered') db.prepare("UPDATE orders SET payment_status = 'Paid' WHERE id = ?").run(order.id);
    });
    res.json(loadOrder(order.id));
  })
);

// GET /api/orders/:id (owner or admin)
router.get('/:id', (req, res) => {
  const order = loadOrder(req.params.id);
  if (!order) throw new AppError('Order not found', 404);
  const ownerId = order.user._id || order.user;
  if (ownerId !== req.user._id && req.user.role !== 'admin') throw new AppError('Not allowed', 403);
  res.json(order);
});

// PUT /api/orders/:id/cancel  (customer can cancel until it is shipped)
router.put('/:id/cancel', (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!order) throw new AppError('Order not found', 404);
  if (!['Placed', 'Confirmed'].includes(order.status)) throw new AppError('Order can no longer be cancelled', 400);
  tx(() => { restoreStock(order.id); setStatus(order.id, 'Cancelled'); });
  res.json(loadOrder(order.id));
});

module.exports = router;
