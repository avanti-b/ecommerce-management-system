const express            = require('express');
const db                 = require('../config/db');
const { auth, adminOnly} = require('../middleware/auth');

const router = express.Router();

// GET /api/admin/dashboard  – aggregated KPIs
router.get('/dashboard', auth, adminOnly, async (req, res) => {
  try {
    const [[revenue]]  = await db.query(`SELECT COALESCE(SUM(total_amount),0) AS total_revenue,
                                         COUNT(*) AS total_orders FROM Orders WHERE status != 'cancelled'`);
    const [[users]]    = await db.query(`SELECT COUNT(*) AS total_users FROM Users WHERE role='customer'`);
    const [[products]] = await db.query(`SELECT COUNT(*) AS total_products FROM Products WHERE is_active=1`);
    const [topProducts]= await db.query(`
      SELECT p.name, p.image_url, SUM(oi.quantity) AS units_sold,
             SUM(oi.quantity * oi.unit_price) AS revenue
      FROM OrderItems oi
      JOIN Products p ON oi.product_id = p.product_id
      JOIN Orders o   ON oi.order_id = o.order_id
      WHERE o.status != 'cancelled'
      GROUP BY oi.product_id ORDER BY units_sold DESC LIMIT 5`);
    const [recentOrders] = await db.query(`
      SELECT o.order_id, o.total_amount, o.status, o.ordered_at,
             u.name AS customer_name
      FROM Orders o JOIN Users u ON o.user_id = u.user_id
      ORDER BY o.ordered_at DESC LIMIT 5`);
    const [categoryRevenue] = await db.query(`
      SELECT c.name AS category, SUM(oi.quantity * oi.unit_price) AS revenue
      FROM OrderItems oi
      JOIN Products p ON oi.product_id = p.product_id
      JOIN Categories c ON p.category_id = c.category_id
      JOIN Orders o ON oi.order_id = o.order_id
      WHERE o.status != 'cancelled'
      GROUP BY c.category_id ORDER BY revenue DESC`);
    const [lowStock] = await db.query(`
      SELECT product_id, name, stock, brand
      FROM Products WHERE is_active=1 AND stock < 20 ORDER BY stock ASC LIMIT 10`);
    const [ordersByStatus] = await db.query(`
      SELECT status, COUNT(*) AS count FROM Orders GROUP BY status`);

    res.json({
      success: true,
      data: {
        kpis: { ...revenue, ...users, ...products },
        topProducts, recentOrders, categoryRevenue, lowStock, ordersByStatus
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/users
router.get('/users', auth, adminOnly, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT u.user_id, u.name, u.email, u.role, u.phone, u.created_at,
             COUNT(o.order_id) AS order_count,
             COALESCE(SUM(o.total_amount),0) AS total_spent
      FROM Users u
      LEFT JOIN Orders o ON o.user_id = u.user_id AND o.status != 'cancelled'
      GROUP BY u.user_id ORDER BY u.created_at DESC`);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
