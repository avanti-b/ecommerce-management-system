# ✦ NEXUS — Database-Driven Electronic Commerce Management System

A full-stack e-commerce platform built with **Node.js + Express + MySQL + Vanilla JS**, featuring a luxury dark-themed UI with gold accents.

---

## 🏗️ Project Structure

```
ecommerce/
├── database.sql                  ← MySQL schema + sample data
├── render.yaml                   ← Render deployment config
├── .gitignore
├── backend/
│   ├── server.js                 ← Express entry point
│   ├── package.json
│   ├── .env.example              ← Copy to .env
│   ├── config/
│   │   └── db.js                 ← MySQL connection pool
│   ├── middleware/
│   │   └── auth.js               ← JWT auth + admin guard
│   └── routes/
│       ├── auth.js               ← Register, Login, Profile
│       ├── products.js           ← CRUD + search/filter
│       ├── categories.js         ← Category hierarchy
│       ├── orders.js             ← Place order (transaction)
│       ├── reviews.js            ← Product reviews
│       └── admin.js              ← Dashboard KPIs + users
└── frontend/
    ├── index.html                ← Homepage (hero + featured)
    ├── css/
    │   └── style.css             ← Full custom CSS, dark luxury theme
    ├── js/
    │   └── api.js                ← API client, Cart, Auth, fmt helpers
    └── pages/
        ├── products.html         ← Browse + filter + search
        ├── checkout.html         ← Cart checkout + order placement
        ├── orders.html           ← Customer order history
        └── admin.html            ← Full admin dashboard
```

---

## 🗄️ Database Schema

| Table        | Key Columns | Notes |
|-------------|-------------|-------|
| **Users**       | user_id, name, email, password, role | role: customer / admin |
| **Categories**  | category_id, name, parent_id         | Self-referencing (hierarchy) |
| **Products**    | product_id, category_id, price, stock | FK → Categories |
| **Orders**      | order_id, user_id, status, total_amount | FK → Users |
| **OrderItems**  | item_id, order_id, product_id, quantity | FK → Orders + Products |
| **Reviews**     | review_id, product_id, user_id, rating | Unique per user+product |

---

## ⚡ Run Locally

### Prerequisites
- **Node.js** v18+ 
- **MySQL** 8.0+ (running locally)

### Step 1 — Set up MySQL database

```bash
mysql -u root -p
```

Then inside MySQL:
```sql
source /path/to/ecommerce/database.sql
```

Or via command line:
```bash
mysql -u root -p < database.sql
```

### Step 2 — Configure backend

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=ecommerce_db
JWT_SECRET=any_long_random_string_here
JWT_EXPIRES_IN=7d
PORT=5000
```

### Step 3 — Install dependencies & start backend

```bash
cd backend
npm install
npm run dev       # development (auto-reload)
# OR
npm start         # production
```

Backend runs at: **http://localhost:5000**

### Step 4 — Open frontend

⚠️ Do NOT open index.html directly via file://. 
Always use Option B or C (Live Server or npx serve) 
otherwise API calls will fail silently.

Since the frontend is plain HTML/CSS/JS, just open it in a browser:

**Option A — Direct file open:**
```
Open frontend/index.html in your browser
```

**Option B — Using VS Code Live Server (recommended):**
Install the "Live Server" extension, right-click `frontend/index.html` → Open with Live Server.

**Option C — Serve with Node:**
```bash
npx serve frontend -p 3000
```
Then visit **http://localhost:3000**

### Default Login Credentials

| Role     | Email                | Password     |
|----------|---------------------|--------------|
| Admin    | admin@shop.com      | password123  |
| Customer | alice@email.com     | password123  |
| Customer | bob@email.com       | password123  |

---

## 🔌 REST API Reference

### Auth
| Method | Endpoint           | Auth | Description |
|--------|--------------------|------|-------------|
| POST   | /api/auth/register | —    | Register new user |
| POST   | /api/auth/login    | —    | Login, returns JWT |
| GET    | /api/auth/me       | ✓    | Get own profile |
| PUT    | /api/auth/profile  | ✓    | Update profile |

### Products
| Method | Endpoint              | Auth  | Description |
|--------|-----------------------|-------|-------------|
| GET    | /api/products         | —     | List + filter + paginate |
| GET    | /api/products/featured| —     | Top-rated products |
| GET    | /api/products/:id     | —     | Single product + reviews |
| POST   | /api/products         | Admin | Create product |
| PUT    | /api/products/:id     | Admin | Update product |
| DELETE | /api/products/:id     | Admin | Soft-delete (deactivate) |

### Orders
| Method | Endpoint                  | Auth  | Description |
|--------|---------------------------|-------|-------------|
| POST   | /api/orders               | ✓     | Place order (with **transaction**) |
| GET    | /api/orders               | ✓     | My orders (admin: all orders) |
| GET    | /api/orders/:id           | ✓     | Order details |
| PUT    | /api/orders/:id/status    | Admin | Update order status |

### Admin
| Method | Endpoint             | Auth  | Description |
|--------|----------------------|-------|-------------|
| GET    | /api/admin/dashboard | Admin | KPIs, charts, top products |
| GET    | /api/admin/users     | Admin | All users with stats |

---

## 🚀 Deploy Online

### Backend on Render (Free Tier)

1. Push your project to **GitHub**

2. Go to [render.com](https://render.com) → New → Web Service

3. Connect your GitHub repo

4. Configure:
   - **Build Command:** `cd backend && npm install`
   - **Start Command:** `cd backend && node server.js`
   - **Environment:** Node

5. Add environment variables:
   ```
   NODE_ENV=production
   DB_HOST=<your mysql host>
   DB_USER=<your mysql user>
   DB_PASSWORD=<your mysql password>
   DB_NAME=ecommerce_db
   JWT_SECRET=<random long string>
   ```

6. For MySQL, use **PlanetScale** (free tier) or **Railway MySQL**:
   - Sign up at [planetscale.com](https://planetscale.com)
   - Create a database, get connection string
   - Use `?ssl={"rejectUnauthorized":true}` in connection or set `ssl` in db.js

### Frontend on Netlify (Free)

1. Update `API_BASE` in `frontend/js/api.js`:
   ```javascript
   const API_BASE = 'https://your-render-service.onrender.com/api';
   ```

2. Go to [netlify.com](https://netlify.com) → Add New Site → Deploy manually

3. Drag & drop the `frontend/` folder

4. Done! Your frontend is live.

### Alternative: Serve frontend from Express (same origin)

Set `NODE_ENV=production` in your Render service. Express will serve `frontend/` as static files from `/`.

---


## ✨ Features Overview

### Customer Features
- 🔐 Register / Login with JWT authentication
- 🛍️ Browse products with real-time search & filters (category, price, brand, sort)
- ⭐ View product details and reviews
- 🛒 Cart management (localStorage, persistent across pages)
- 💳 Checkout with address + payment method selection
- 📦 Order history with detailed item breakdown

### Admin Features
- 📊 Dashboard with revenue KPIs, order stats, category charts
- ➕ Add / Edit / Deactivate products with image URL
- 🗂️ Manage category hierarchy (parent/child)
- 📋 View all orders, update status per order
- 👥 User list with order count & total spend
- 📉 Inventory tracker with low-stock alerts + quick stock update

### Technical Highlights
- 🔒 Password hashing with **bcryptjs**
- 🎫 JWT authentication (7-day expiry)
- ⚡ **MySQL transactions** for order placement (stock decrement is atomic)
- 🔗 SQL JOINs, GROUP BY, aggregates (AVG, COUNT, SUM)
- 🌿 Self-referencing FK for category hierarchy
- 🔍 Full-text product search with parameterized queries
- 📄 Pagination on product listings
- 🎨 Fully responsive dark luxury UI

---

## 📸 Pages

| Page | URL | Access |
|------|-----|--------|
| Homepage | `/index.html` | Public |
| Product Listing | `/pages/products.html` | Public |
| Checkout | `/pages/checkout.html` | Customer |
| Order History | `/pages/orders.html` | Customer |
| Admin Dashboard | `/pages/admin.html` | Admin only |

---

## 👨‍💻 Project Development

NEXUS was primarily designed and developed by **Avantika B**, including the system architecture, backend APIs, frontend implementation, authentication flow, database design, and deployment configuration.

The repository also includes collaborative development contributions reflected in the commit history.

