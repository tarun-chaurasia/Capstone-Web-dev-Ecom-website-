const router = require('express').Router();
const { db } = require('../db');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect, adminOnly);

// GET /api/admin/stats -> numbers for the dashboard
router.get('/stats', (req, res) => {
  const since = new Date();
  since.setDate(since.getDate() - 6);
  since.setHours(0, 0, 0, 0);

  const count = (sql) => db.prepare(sql).get().n;
  res.json({
    users: count("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'"),
    products: count('SELECT COUNT(*) AS n FROM products'),
    orders: count('SELECT COUNT(*) AS n FROM orders'),
    revenue: db.prepare("SELECT COALESCE(SUM(total), 0) AS n FROM orders WHERE status != 'Cancelled'").get().n,
    byStatus: db.prepare('SELECT status AS _id, COUNT(*) AS count FROM orders GROUP BY status').all(),
    lowStock: db.prepare('SELECT CAST(id AS TEXT) AS _id, name, stock FROM products WHERE stock <= 5 ORDER BY stock LIMIT 8').all(),
    daily: db
      .prepare(
        `SELECT substr(created_at, 1, 10) AS _id, SUM(total) AS revenue, COUNT(*) AS orders
         FROM orders WHERE created_at >= ? AND status != 'Cancelled' GROUP BY 1 ORDER BY 1`
      )
      .all(since.toISOString()),
    topProducts: db.prepare('SELECT CAST(id AS TEXT) AS _id, name, sold, price FROM products ORDER BY sold DESC LIMIT 5').all(),
  });
});

module.exports = router;
