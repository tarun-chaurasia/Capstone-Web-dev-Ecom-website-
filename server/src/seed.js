// Run: npm run seed   (wipes data and inserts demo users, categories, products, coupons)
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db, tx } = require('./db');

const cats = [
  ['Electronics', '🎧'], ['Fashion', '👕'], ['Home & Kitchen', '🏠'], ['Books', '📚'], ['Sports', '⚽'], ['Beauty', '💄'],
];

// [name, brand, price, mrp, category, stock, description]
const prods = [
  ['Wireless Bluetooth Headphones', 'SoundMax', 1999, 3499, 'Electronics', 40, 'Over-ear headphones with 30-hour battery and deep bass.'],
  ['Smart Watch Series 5', 'FitPulse', 2999, 5999, 'Electronics', 25, 'Heart-rate, SpO2 and sleep tracking with 7-day battery.'],
  ['Portable Power Bank 20000mAh', 'ChargeUp', 1299, 1999, 'Electronics', 60, 'Fast charging power bank with dual USB output.'],
  ['Mechanical Keyboard RGB', 'KeyForge', 2499, 3999, 'Electronics', 18, 'Hot-swappable blue switches with per-key RGB lighting.'],
  ['Bluetooth Speaker Mini', 'SoundMax', 899, 1499, 'Electronics', 3, 'Waterproof pocket speaker with 12 hours playtime.'],
  ['Men Cotton Casual Shirt', 'UrbanWear', 799, 1599, 'Fashion', 80, 'Breathable slim-fit cotton shirt for everyday wear.'],
  ['Women Denim Jacket', 'UrbanWear', 1499, 2499, 'Fashion', 35, 'Classic washed denim jacket with a relaxed fit.'],
  ['Running Shoes Lite', 'StrideX', 1799, 2999, 'Fashion', 50, 'Lightweight mesh running shoes with cushioned sole.'],
  ['Leather Wallet', 'CraftHide', 499, 999, 'Fashion', 100, 'Genuine leather bi-fold wallet with 6 card slots.'],
  ['Non-stick Cookware Set (5 pcs)', 'ChefMate', 2199, 3999, 'Home & Kitchen', 22, 'Induction-friendly non-stick set with glass lids.'],
  ['Electric Kettle 1.5L', 'ChefMate', 699, 1199, 'Home & Kitchen', 45, 'Stainless steel kettle with auto shut-off.'],
  ['Ceramic Coffee Mug Set (4)', 'HomeNest', 599, 999, 'Home & Kitchen', 70, 'Microwave-safe matte finish mugs.'],
  ['LED Desk Lamp', 'HomeNest', 849, 1399, 'Home & Kitchen', 0, 'Touch dimming lamp with 3 colour modes.'],
  ['Atomic Habits', 'James Clear', 399, 699, 'Books', 120, 'An easy and proven way to build good habits and break bad ones.'],
  ['The Psychology of Money', 'Morgan Housel', 349, 599, 'Books', 90, 'Timeless lessons on wealth, greed and happiness.'],
  ['Clean Code', 'Robert C. Martin', 899, 1299, 'Books', 30, 'A handbook of agile software craftsmanship.'],
  ['Yoga Mat 6mm', 'FlexFit', 599, 1199, 'Sports', 65, 'Anti-slip eco-friendly mat with carry strap.'],
  ['Adjustable Dumbbell Set 20kg', 'IronCore', 2799, 4499, 'Sports', 15, 'Home gym dumbbells with quick-lock plates.'],
  ['Cricket Bat (English Willow)', 'StrideX', 3499, 5499, 'Sports', 8, 'Grade 2 willow bat, balanced pickup.'],
  ['Vitamin C Face Serum', 'GlowLab', 549, 899, 'Beauty', 75, 'Brightening serum with 15% Vitamin C and hyaluronic acid.'],
  ['Beard Trimmer Pro', 'GroomX', 1199, 1999, 'Beauty', 40, 'Cordless trimmer with 20 length settings.'],
];


function runSeed() {
  tx(() => {
    for (const t of ['order_status_history', 'order_items', 'orders', 'reviews', 'wishlist_items', 'cart_items', 'coupons', 'products', 'categories', 'users'])
      db.exec(`DELETE FROM ${t}`);
    db.exec("DELETE FROM sqlite_sequence");

    const addUser = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?,?,?,?)');
    addUser.run('Admin', 'admin@shopsphere.com', bcrypt.hashSync('admin123', 10), 'admin');
    addUser.run('Demo Customer', 'user@shopsphere.com', bcrypt.hashSync('user123', 10), 'customer');

    const catId = {};
    for (const [name, emoji] of cats) catId[name] = db.prepare('INSERT INTO categories (name, emoji) VALUES (?,?)').run(name, emoji).lastInsertRowid;

    for (const [name, brand, price, mrp, cat, stock, description] of prods)
      db.prepare('INSERT INTO products (name, brand, price, mrp, category_id, stock, description) VALUES (?,?,?,?,?,?,?)').run(name, brand, price, mrp, catId[cat], stock, description);

    db.prepare('INSERT INTO coupons (code, type, value, min_order, max_discount) VALUES (?,?,?,?,?)').run('WELCOME10', 'percent', 10, 500, 300);
    db.prepare('INSERT INTO coupons (code, type, value, min_order, max_discount) VALUES (?,?,?,?,?)').run('FLAT200', 'flat', 200, 1500, 0);
  });
}

module.exports = runSeed;

if (require.main === module) {
  runSeed();
  console.log('Seeded ✔  admin: admin@shopsphere.com / admin123   |   user: user@shopsphere.com / user123');
}
