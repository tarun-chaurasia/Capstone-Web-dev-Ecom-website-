// Converts SQL rows into the JSON shape the React app expects (ids are strings named _id).
const { db } = require('../db');

const toUser = (r) =>
  r && { id: r.id, _id: String(r.id), name: r.name, email: r.email, role: r.role, address: r.address ? JSON.parse(r.address) : undefined };

const toCategory = (r) => r && { _id: String(r.id), name: r.name, emoji: r.emoji };

const PRODUCT_SELECT = `SELECT p.*, c.name AS cat_name, c.emoji AS cat_emoji
  FROM products p LEFT JOIN categories c ON c.id = p.category_id`;

const toProduct = (r) =>
  r && {
    _id: String(r.id),
    name: r.name,
    description: r.description,
    price: r.price,
    mrp: r.mrp ?? undefined,
    brand: r.brand,
    image: r.image,
    stock: r.stock,
    rating: r.rating,
    numReviews: r.num_reviews,
    sold: r.sold,
    createdAt: r.created_at,
    category: { _id: String(r.category_id), name: r.cat_name, emoji: r.cat_emoji },
  };

const getProduct = (id) => toProduct(db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(id));

const toCoupon = (r) =>
  r && { _id: String(r.id), code: r.code, type: r.type, value: r.value, minOrder: r.min_order, maxDiscount: r.max_discount, expiresAt: r.expires_at, active: !!r.active };

const toReview = (r) =>
  r && { _id: String(r.id), product: String(r.product_id), user: String(r.user_id), userName: r.user_name, rating: r.rating, comment: r.comment, createdAt: r.created_at };

// Build full order objects (items + status history) for a list of order rows
function toOrders(rows) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const ph = ids.map(() => '?').join(',');
  const items = db.prepare(`SELECT * FROM order_items WHERE order_id IN (${ph}) ORDER BY id`).all(...ids);
  const hist = db.prepare(`SELECT * FROM order_status_history WHERE order_id IN (${ph}) ORDER BY id`).all(...ids);
  return rows.map((r) => ({
    _id: String(r.id),
    user: r.user_name !== undefined ? { _id: String(r.user_id), name: r.user_name, email: r.user_email } : String(r.user_id),
    items: items
      .filter((i) => i.order_id === r.id)
      .map((i) => ({ product: i.product_id ? String(i.product_id) : undefined, name: i.name, image: i.image, price: i.price, qty: i.qty })),
    shippingAddress: JSON.parse(r.shipping_address),
    paymentMethod: r.payment_method,
    paymentStatus: r.payment_status,
    subtotal: r.subtotal,
    discount: r.discount,
    couponCode: r.coupon_code || undefined,
    shipping: r.shipping,
    total: r.total,
    status: r.status,
    statusHistory: hist.filter((h) => h.order_id === r.id).map((h) => ({ status: h.status, at: h.at })),
    createdAt: r.created_at,
  }));
}

const ORDER_SELECT = `SELECT o.*, u.name AS user_name, u.email AS user_email FROM orders o JOIN users u ON u.id = o.user_id`;

module.exports = { toUser, toCategory, toProduct, getProduct, PRODUCT_SELECT, toCoupon, toReview, toOrders, ORDER_SELECT };
