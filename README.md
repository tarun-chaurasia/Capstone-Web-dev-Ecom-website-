# 🛍️ ShopSphere – E-Commerce & Order Management System

**Full Stack Capstone Project (Theme 3)** · React.js + Node.js/Express.js + **SQLite** (relational database)

ShopSphere is a complete online shopping application. Customers can browse and search products, save favourites, manage a cart, apply coupons, place orders and track them. Admins manage products, categories, coupons and orders from a dashboard.

- **Live app:** (https://capstone-web-dev-ecom-website.vercel.app)
- **API:** https://capstone-web-dev-ecom-website.onrender.com
- **GitHub:** `<add your repo link>`

## ✨ Features

### Required (Theme 3)
| Requirement | Where |
|---|---|
| User authentication (signup / login / logout) | JWT + bcrypt, `routes/auth.js`, `AuthContext.jsx` |
| Product listing & category management | Public product pages, admin CRUD for products & categories |
| Search & filters | Keyword search, category, price range, rating, in-stock, sorting, pagination |
| Shopping cart & wishlist | Stored per user in DB, synced across devices |
| Place orders & order history | Checkout with address + payment method, "My orders" page |
| Admin product & order management | `/admin` panel (role-based access) |

### Extra features (beyond the minimum)
1. **Ratings & reviews** – one review per user per product; average rating auto-recalculated.
2. **Coupon system** – percent / flat coupons with min-order, max-discount and enable/disable (admin CRUD).
3. **Order tracking timeline** – Placed → Confirmed → Shipped → Delivered with dates.
4. **Order cancellation with stock restore** – customer or admin cancel returns stock.
5. **Admin dashboard** – revenue, orders, 7-day revenue chart, low-stock alerts, top sellers.
6. **Atomic stock reservation** – prevents overselling when two users buy the last item.

## 🧰 Tech stack
- **Frontend:** React 18, Vite, React Router v6, Axios, plain CSS (responsive)
- **Backend:** Node.js, Express.js, JWT, bcryptjs
- **Database:** SQLite (file based, `better-sqlite3` or Node's built-in `node:sqlite`) with hand-written SQL

## 📁 Folder structure
```
shopsphere/
├── server/                 # REST API
│   └── src/
│       ├── db.js           # connection + CREATE TABLE schema + transaction helper
│       ├── routes/         # auth, products, categories, cart, wishlist, coupons, orders, admin
│       ├── middleware/     # auth (protect/adminOnly), errorHandler
│       ├── utils/          # validate, mappers (SQL row -> JSON), coupon, AppError
│       ├── app.js  server.js  seed.js
└── client/                 # React app
    └── src/
        ├── pages/ (+ admin/)  components/  context/  api.js  styles.css
```

## 🚀 Local setup

**Prerequisites:** Node.js 18+ (Node 22.5+ needs no native build). No database installation needed – SQLite is just a file.

```bash
# 1. Backend
cd server
npm install
cp .env.example .env        # then edit JWT_SECRET
npm run dev                 # http://localhost:5000  (demo data is seeded automatically on first start)

# 2. Frontend (new terminal)
cd client
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm run dev                 # http://localhost:5173
```
`npm run seed` resets the database to the demo data at any time. The database file is `server/src/data/shopsphere.db`.

**Demo accounts (created by seed):**
| Role | Email | Password |
|---|---|---|
| Admin | admin@shopsphere.com | admin123 |
| Customer | user@shopsphere.com | user123 |

Demo coupons: `WELCOME10` (10% up to ₹300, min ₹500), `FLAT200` (₹200 off, min ₹1500).

## ☁️ Deployment
1. **Backend on Render:** New → Web Service → connect GitHub repo → *Root directory:* `server` → *Build:* `npm install` → *Start:* `npm start`. Add env vars `JWT_SECRET` and `CLIENT_URL` (your Vercel URL, set after step 2). Demo data is created automatically on first start.
2. **Frontend on Vercel:** Import repo → *Root directory:* `client` → framework Vite → env var `VITE_API_URL=https://<your-render-app>.onrender.com/api`. (`vercel.json` already handles React Router refresh.)
3. Go back to Render, set `CLIENT_URL` to the Vercel URL and redeploy.

> ⚠️ Render's free tier has no persistent disk, so the SQLite file is **reset on every redeploy/restart** (demo data is re-seeded automatically). Fine for a demo; for real persistence attach a Render Disk (paid) and set `DB_PATH` to it. The free tier also sleeps after inactivity – open the API link once before your demo.

## 🗄️ Database schema (SQLite, 10 tables)
| Table | Key columns |
|---|---|
| **users** | id, name, email (UNIQUE), password (bcrypt hash), role (`customer`/`admin`), address (JSON) |
| **categories** | id, name (UNIQUE), emoji |
| **products** | id, name, description, price, mrp, brand, image, stock (CHECK ≥ 0), rating, num_reviews, sold, `category_id → categories` |
| **cart_items** | `user_id → users`, `product_id → products`, qty · PK (user_id, product_id) |
| **wishlist_items** | `user_id → users`, `product_id → products` · PK (user_id, product_id) |
| **reviews** | `product_id`, `user_id`, rating (1–5), comment · UNIQUE (product_id, user_id) |
| **coupons** | code (UNIQUE), type (`percent`/`flat`), value, min_order, max_discount, expires_at, active |
| **orders** | id, `user_id → users`, shipping_address (JSON), payment_method/status, subtotal, discount, coupon_code, shipping, total, status |
| **order_items** | `order_id → orders`, `product_id` (nullable), name, image, price, qty |
| **order_status_history** | `order_id → orders`, status, at (tracking timeline) |

Relationships: users 1—N orders · orders 1—N order_items · categories 1—N products · users N—M products through cart_items and wishlist_items · products 1—N reviews.

Design decisions worth explaining in the viva:
- **Many-to-many via join tables** – cart and wishlist are `users ↔ products` junction tables with a composite primary key, so a product can't be added twice.
- **order_items are snapshots** – name/price are copied at purchase time so old orders never change if a product is edited or deleted (`product_id` becomes NULL if deleted).
- **Foreign keys + ON DELETE** – deleting a product cascades to cart/wishlist/reviews; categories with products cannot be deleted.
- **CHECK constraints** – stock can never go below 0 even if application code has a bug.
- **Transactions** – order placement runs in `BEGIN IMMEDIATE … COMMIT`; any error → `ROLLBACK`, so stock, order and cart are always consistent.
- **Totals computed on the server** – the client only sends the coupon code; price, discount and shipping are recalculated from the database so they can't be tampered with.

## 🔐 Authentication & authorization flow
1. `POST /api/auth/register` or `/login` → server validates, hashes password with **bcrypt** (10 rounds) and returns a **JWT** (7 days) + user.
2. React stores the token in `localStorage`; an Axios interceptor adds `Authorization: Bearer <token>` to every request.
3. `protect` middleware verifies the token and loads `req.user`. `adminOnly` checks `req.user.role === 'admin'` (403 otherwise).
4. On refresh, `AuthContext` calls `GET /api/auth/me` to restore the session. **Logout** removes the token client-side (JWT is stateless).
5. Frontend route guards (`PrivateRoute`, `AdminRoute`) redirect unauthenticated users / non-admins; the **real security is on the backend**.
6. Registration never accepts a `role` field, so users cannot make themselves admin.

## 📡 REST API
Base URL: `/api` · 🔒 = login required · 👑 = admin only

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Login, returns JWT |
| GET | `/auth/me` 🔒 | Current user |
| PUT | `/auth/profile` 🔒 | Update name / default address |
| GET | `/categories` | List categories |
| POST / PUT / DELETE | `/categories[/:id]` 👑 | Manage categories (cannot delete if products exist) |
| GET | `/products` | List: `q, category, minPrice, maxPrice, minRating, inStock, sort, page, limit` |
| GET | `/products/:id` | Product details |
| POST / PUT / DELETE | `/products[/:id]` 👑 | Manage products |
| GET | `/products/:id/reviews` | Reviews of a product |
| POST | `/products/:id/reviews` 🔒 | Add / update own review |
| GET | `/cart` 🔒 | Get cart |
| POST | `/cart` 🔒 | Add `{productId, qty}` (checks stock) |
| PUT | `/cart/:productId` 🔒 | Set quantity |
| DELETE | `/cart/:productId` · `/cart` 🔒 | Remove item / clear cart |
| GET | `/wishlist` 🔒 | Get wishlist |
| POST | `/wishlist/:productId` 🔒 | Toggle item |
| DELETE | `/wishlist/:productId` 🔒 | Remove item |
| POST | `/coupons/validate` 🔒 | Check coupon `{code, subtotal}` |
| GET / POST / PUT / DELETE | `/coupons[/:id]` 👑 | Manage coupons |
| POST | `/orders` 🔒 | Place order from cart |
| GET | `/orders/mine` 🔒 | My order history |
| GET | `/orders/:id` 🔒 | Order details (owner or admin) |
| PUT | `/orders/:id/cancel` 🔒 | Cancel (only Placed / Confirmed) |
| GET | `/orders` 👑 | All orders (`?status=`) |
| PUT | `/orders/:id/status` 👑 | Update order status |
| GET | `/admin/stats` 👑 | Dashboard statistics |

## ✅ Validation & error handling
- **Frontend:** inline field errors on signup/login, checkout (phone, pincode), product & coupon forms.
- **Backend:** `utils/validate.js` + SQL constraints (NOT NULL, CHECK, UNIQUE, FOREIGN KEY); central `errorHandler` converts validation, duplicate-key (409), cast and JWT errors into clean JSON `{ message }` responses with proper HTTP codes.

## 🎤 Viva cheat-sheet
- **Order placement steps:** validate address → load cart → `UPDATE products SET stock = stock - qty WHERE id = ? AND stock >= qty` for each item → compute subtotal/coupon/shipping → insert order, items and history → clear cart, all in one SQL transaction. If any step fails everything rolls back.
- **SQL injection:** every query uses `?` placeholders (prepared statements), never string concatenation of user input.
- **Free delivery** above ₹999, otherwise ₹49 (`routes/orders.js`).
- **Payments:** UPI / Card are *simulated* (no gateway); COD stays "Pending" until delivered. A real gateway (Razorpay/Stripe) is the natural next step.
- **Future work:** image upload (Cloudinary), email notifications, payment gateway, refresh tokens.
