const express            = require('express');
const db                 = require('../config/db');
const { auth, adminOnly} = require('../middleware/auth');

const router = express.Router();

// ── POST /api/orders  ──  PLACE ORDER (transaction) ────────
router.post('/', auth, async (req, res) => {
  const { items, shipping_address, payment_method, notes } = req.body;
  // items: [{ product_id, quantity }]
  if (!items || !items.length)
    return res.status(400).json({ success: false, message: 'Order must have at least one item' });
  if (!shipping_address)
    return res.status(400).json({ success: false, message: 'Shipping address required' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    let total = 0;
    const enriched = [];

    // Lock rows and validate stock
    for (const item of items) {
      const [[product]] = await conn.query(
        'SELECT product_id, name, price, stock FROM Products WHERE product_id = ? AND is_active = 1 FOR UPDATE',
        [item.product_id]);

      if (!product)
        throw new Error(`Product #${item.product_id} not found or inactive`);
      if (product.stock < item.quantity)
        throw new Error(`Insufficient stock for "${product.name}" (available: ${product.stock})`);

      const lineTotal = product.price * item.quantity;
      total += lineTotal;
      enriched.push({ ...item, unit_price: product.price });
    }

    // Insert order
    const [orderResult] = await conn.query(
      'INSERT INTO Orders (user_id, total_amount, shipping_address, payment_method, notes) VALUES (?,?,?,?,?)',
      [req.user.user_id, total.toFixed(2), shipping_address, payment_method || 'COD', notes || null]);
    const orderId = orderResult.insertId;

    // Insert items & decrement stock
    for (const item of enriched) {
      await conn.query(
        'INSERT INTO OrderItems (order_id, product_id, quantity, unit_price) VALUES (?,?,?,?)',
        [orderId, item.product_id, item.quantity, item.unit_price]);
      await conn.query(
        'UPDATE Products SET stock = stock - ? WHERE product_id = ?',
        [item.quantity, item.product_id]);
    }

    await conn.commit();
    res.status(201).json({
      success: true, message: 'Order placed successfully',
      order_id: orderId, total_amount: total.toFixed(2) });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
});

// ── GET /api/orders  (customer sees own, admin sees all) ───
router.get('/', auth, async (req, res) => {
  try {
    let sql, params;
    if (req.user.role === 'admin') {
      sql = `SELECT o.*, u.name AS customer_name, u.email,
               COUNT(oi.item_id) AS item_count
             FROM Orders o
             JOIN Users u ON o.user_id = u.user_id
             LEFT JOIN OrderItems oi ON oi.order_id = o.order_id
             GROUP BY o.order_id ORDER BY o.ordered_at DESC`;
      params = [];
    } else {
      sql = `SELECT o.*, COUNT(oi.item_id) AS item_count
             FROM Orders o
             LEFT JOIN OrderItems oi ON oi.order_id = o.order_id
             WHERE o.user_id = ?
             GROUP BY o.order_id ORDER BY o.ordered_at DESC`;
      params = [req.user.user_id];
    }
    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/orders/:id  (detail) ──────────────────────────
router.get('/:id', auth, async (req, res) => {
  try {
    const [[order]] = await db.query(`
      SELECT o.*, u.name AS customer_name, u.email, u.phone
      FROM Orders o JOIN Users u ON o.user_id = u.user_id
      WHERE o.order_id = ?`, [req.params.id]);

    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (req.user.role !== 'admin' && order.user_id !== req.user.user_id)
      return res.status(403).json({ success: false, message: 'Forbidden' });

    const [items] = await db.query(`
      SELECT oi.*, p.name AS product_name, p.image_url, p.brand
      FROM OrderItems oi
      JOIN Products p ON oi.product_id = p.product_id
      WHERE oi.order_id = ?`, [req.params.id]);

    res.json({ success: true, data: { ...order, items } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── PUT /api/orders/:id/status  (admin) ────────────────────
router.put('/:id/status', auth, adminOnly, async (req, res) => {
  const { status } = req.body;
  const valid = ['pending','confirmed','shipped','delivered','cancelled'];
  if (!valid.includes(status))
    return res.status(400).json({ success: false, message: 'Invalid status' });
  try {
    await db.query('UPDATE Orders SET status=? WHERE order_id=?', [status, req.params.id]);
    res.json({ success: true, message: 'Order status updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
