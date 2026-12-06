const router = require('express').Router();
const { db } = require('../db');
const { toProduct, getProduct, PRODUCT_SELECT, toReview } = require('../utils/mappers');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../utils/validate');
const { protect, adminOnly } = require('../middleware/auth');

const productRules = {
  name: { required: true, minLen: 2, maxLen: 120, label: 'Name' },
  price: { required: true, type: 'number', min: 0, label: 'Price' },
  mrp: { type: 'number', min: 0, label: 'MRP' },
  stock: { required: true, type: 'number', min: 0, label: 'Stock' },
  category: { required: true, label: 'Category' },
};

// shared by create + update: validates and returns the column values
function parseBody(body) {
  validate(body, productRules);
  if (!Number.isInteger(Number(body.stock))) throw new AppError('Stock must be a whole number', 400);
  const catId = Number(body.category);
  if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(catId)) throw new AppError('Category does not exist', 400);
  return [
    String(body.name).trim(), body.description || '', Number(body.price),
    body.mrp === undefined || body.mrp === '' || body.mrp === null ? null : Number(body.mrp),
    catId, body.brand || '', body.image || '', Number(body.stock),
  ];
}

// GET /api/products?q=&category=&minPrice=&maxPrice=&inStock=&minRating=&sort=&page=&limit=
router.get('/', (req, res) => {
  const { q, category, minPrice, maxPrice, inStock, sort = 'new', minRating } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 12, 60);

  const where = [];
  const args = [];
  if (q && q.trim()) {
    const like = `%${q.trim().replace(/[\\%_]/g, '\\$&')}%`;
    where.push(`(p.name LIKE ? ESCAPE '\\' OR p.brand LIKE ? ESCAPE '\\' OR p.description LIKE ? ESCAPE '\\')`);
    args.push(like, like, like);
  }
  if (category) { where.push('p.category_id = ?'); args.push(Number(category)); }
  if (minPrice) { where.push('p.price >= ?'); args.push(Number(minPrice)); }
  if (maxPrice) { where.push('p.price <= ?'); args.push(Number(maxPrice)); }
  if (inStock === 'true') where.push('p.stock > 0');
  if (minRating) { where.push('p.rating >= ?'); args.push(Number(minRating)); }

  const orders = {
    new: 'p.created_at DESC, p.id DESC',
    'price-asc': 'p.price ASC',
    'price-desc': 'p.price DESC',
    rating: 'p.rating DESC, p.num_reviews DESC',
    popular: 'p.sold DESC',
  };
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const total = db.prepare(`SELECT COUNT(*) AS n FROM products p ${w}`).get(...args).n;
  const items = db
    .prepare(`${PRODUCT_SELECT} ${w} ORDER BY ${orders[sort] || orders.new} LIMIT ? OFFSET ?`)
    .all(...args, limit, (page - 1) * limit)
    .map(toProduct);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

router.get('/:id', (req, res) => {
  const p = getProduct(req.params.id);
  if (!p) throw new AppError('Product not found', 404);
  res.json(p);
});

router.post(
  '/',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    const v = parseBody(req.body); // rating/sold are computed fields, ignored from client
    const info = db
      .prepare('INSERT INTO products (name, description, price, mrp, category_id, brand, image, stock) VALUES (?,?,?,?,?,?,?,?)')
      .run(...v);
    res.status(201).json(getProduct(info.lastInsertRowid));
  })
);

router.put(
  '/:id',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    const v = parseBody(req.body);
    const info = db
      .prepare('UPDATE products SET name=?, description=?, price=?, mrp=?, category_id=?, brand=?, image=?, stock=? WHERE id=?')
      .run(...v, req.params.id);
    if (!info.changes) throw new AppError('Product not found', 404);
    res.json(getProduct(req.params.id));
  })
);

router.delete(
  '/:id',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    const info = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id); // reviews/cart cascade
    if (!info.changes) throw new AppError('Product not found', 404);
    res.json({ message: 'Product deleted' });
  })
);

// ---------- Reviews ----------
router.get('/:id/reviews', (req, res) =>
  res.json(db.prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC, id DESC').all(req.params.id).map(toReview))
);

// POST /api/products/:id/reviews  (create or update the logged-in user's review)
router.post(
  '/:id/reviews',
  protect,
  asyncHandler(async (req, res) => {
    validate(req.body, {
      rating: { required: true, type: 'number', min: 1, max: 5, label: 'Rating' },
      comment: { maxLen: 500, label: 'Comment' },
    });
    const product = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
    if (!product) throw new AppError('Product not found', 404);

    db.prepare(
      `INSERT INTO reviews (product_id, user_id, user_name, rating, comment) VALUES (?,?,?,?,?)
       ON CONFLICT(product_id, user_id) DO UPDATE SET rating = excluded.rating, comment = excluded.comment, user_name = excluded.user_name`
    ).run(product.id, req.user.id, req.user.name, Math.round(Number(req.body.rating)), req.body.comment || '');

    const agg = db.prepare('SELECT AVG(rating) AS avg, COUNT(*) AS n FROM reviews WHERE product_id = ?').get(product.id);
    const rating = Math.round(agg.avg * 10) / 10;
    db.prepare('UPDATE products SET rating = ?, num_reviews = ? WHERE id = ?').run(rating, agg.n, product.id);
    res.status(201).json({ rating, numReviews: agg.n });
  })
);

module.exports = router;
