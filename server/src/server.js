require('dotenv').config();
const app = require('./app');
const { db } = require('./db');

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing in .env');
  process.exit(1);
}

// First run (or fresh deploy): fill the database with demo data automatically
if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n === 0) {
  require('./seed')();
  console.log('Empty database detected -> demo data seeded');
}

app.listen(PORT, () => console.log(`API running on port ${PORT} (SQLite)`));
