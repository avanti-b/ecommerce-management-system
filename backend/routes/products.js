const express            = require('express');
const db                 = require('../config/db');
const { auth, adminOnly} = require('../middleware/auth');

const router = express.Router();

// ── GET /api/products  (public – search, filter, paginate) ──
router.get('/', async (req, res) => {
  let { search, category, min_price, max_price, sort, page = 1, limit = 12, brand } = req.query;
  page  = Math.max(1, parseInt(page));
  limit = Math.min(50, Math.max(1, parseInt(limit)));
  const offset = (page - 1) * limit;

  let where = ['p.is_active = 1'];
  let params = [];

  if (search) {
    where.push('(p.name LIKE ? OR p.description LIKE ? OR p.brand LIKE ?)');
    const s = `%${search}%`;
    params.push(s, s, s);
  }
  if (category) { where.push('(p.category_id = ? OR c.parent_id = ?)'); params.push(category, category); }
  if (min_price) { where.push('p.price >= ?'); params.push(parseFloat(min_price)); }
  if (max_price) { where.push('p.price <= ?'); params.push(parseFloat(max_price)); }
  if (brand)     { where.push('p.brand = ?');  params.push(brand); }

  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const orderMap = { price_asc:'p.price ASC', price_desc:'p.price DESC',
                     newest:'p.created_at DESC', name:'p.name ASC', rating:'avg_rating DESC' };
  const orderSql = orderMap[sort] || 'p.created_at DESC';

  try {
    const countSql = `
      SELECT COUNT(*) AS total FROM Products p
      JOIN Categories c ON p.category_id = c.category_id ${whereSql}`;
    const [[{total}]] = await db.query(countSql, params);

    const sql = `
      SELECT p.*, c.name AS category_name, c.parent_id,
             ROUND(AVG(r.rating),1) AS avg_rating,
             COUNT(r.review_id) AS review_count
      FROM Products p
      JOIN Categories c ON p.category_id = c.category_id
      LEFT JOIN Reviews r ON r.product_id = p.product_id
      ${whereSql}
      GROUP BY p.product_id
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?`;
    const [rows] = await db.query(sql, [...params, limit, offset]);

    res.json({ success: true, data: rows,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/products/featured  (top-rated) ─────────────────
router.get('/featured', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT p.*, c.name AS category_name,
             ROUND(AVG(r.rating),1) AS avg_rating,
             COUNT(r.review_id) AS review_count
      FROM Products p
      JOIN Categories c ON p.category_id = c.category_id
      LEFT JOIN Reviews r ON r.product_id = p.product_id
      WHERE p.is_active = 1
      GROUP BY p.product_id
      ORDER BY avg_rating DESC, review_count DESC
      LIMIT 8`);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/products/:id ───────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const [[product]] = await db.query(`
      SELECT p.*, c.name AS category_name, cat2.name AS parent_category,
             ROUND(AVG(r.rating),1) AS avg_rating,
             COUNT(r.review_id) AS review_count
      FROM Products p
      JOIN Categories c ON p.category_id = c.category_id
      LEFT JOIN Categories cat2 ON c.parent_id = cat2.category_id
      LEFT JOIN Reviews r ON r.product_id = p.product_id
      WHERE p.product_id = ?
      GROUP BY p.product_id`, [req.params.id]);

    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    const [reviews] = await db.query(`
      SELECT r.*, u.name AS user_name FROM Reviews r
      JOIN Users u ON r.user_id = u.user_id
      WHERE r.product_id = ? ORDER BY r.created_at DESC`, [req.params.id]);

    res.json({ success: true, data: { ...product, reviews } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/products  (admin) ─────────────────────────────
router.post('/', auth, adminOnly, async (req, res) => {
  const { category_id, name, description, price, stock, image_url, brand, sku } = req.body;
  if (!category_id || !name || price == null)
    return res.status(400).json({ success: false, message: 'category_id, name, price required' });
  try {
    const [r] = await db.query(
      'INSERT INTO Products (category_id,name,description,price,stock,image_url,brand,sku) VALUES (?,?,?,?,?,?,?,?)',
      [category_id, name, description||null, price, stock||0, image_url||null, brand||null, sku||null]);
    res.status(201).json({ success: true, message: 'Product created', product_id: r.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── PUT /api/products/:id  (admin) ─────────────────────────
router.put('/:id', auth, adminOnly, async (req, res) => {
  const { category_id, name, description, price, stock, image_url, brand, sku, is_active } = req.body;
  try {
    await db.query(
      `UPDATE Products SET category_id=?,name=?,description=?,price=?,stock=?,
       image_url=?,brand=?,sku=?,is_active=? WHERE product_id=?`,
      [category_id, name, description, price, stock, image_url, brand, sku, is_active, req.params.id]);
    res.json({ success: true, message: 'Product updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── DELETE /api/products/:id  (admin) ──────────────────────
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    await db.query('UPDATE Products SET is_active=0 WHERE product_id=?', [req.params.id]);
    res.json({ success: true, message: 'Product deactivated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
