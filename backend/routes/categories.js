const express            = require('express');
const db                 = require('../config/db');
const { auth, adminOnly} = require('../middleware/auth');

const router = express.Router();

// GET /api/categories – all categories with product count
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.*, cat2.name AS parent_name,
             COUNT(DISTINCT p.product_id) AS product_count
      FROM Categories c
      LEFT JOIN Categories cat2 ON c.parent_id = cat2.category_id
      LEFT JOIN Products p ON p.category_id = c.category_id AND p.is_active = 1
      GROUP BY c.category_id
      ORDER BY c.parent_id IS NULL DESC, c.parent_id, c.name`);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/categories/tree – nested hierarchy
router.get('/tree', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM Categories ORDER BY parent_id, name');
    const map = {};
    const roots = [];
    rows.forEach(r => { map[r.category_id] = { ...r, children: [] }; });
    rows.forEach(r => {
      if (r.parent_id) map[r.parent_id]?.children.push(map[r.category_id]);
      else roots.push(map[r.category_id]);
    });
    res.json({ success: true, data: roots });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/categories (admin)
router.post('/', auth, adminOnly, async (req, res) => {
  const { name, description, parent_id, image_url } = req.body;
  if (!name) return res.status(400).json({ success: false, message: 'Name required' });
  try {
    const [r] = await db.query(
      'INSERT INTO Categories (name, description, parent_id, image_url) VALUES (?,?,?,?)',
      [name, description||null, parent_id||null, image_url||null]);
    res.status(201).json({ success: true, message: 'Category created', category_id: r.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/categories/:id (admin)
router.put('/:id', auth, adminOnly, async (req, res) => {
  const { name, description, parent_id, image_url } = req.body;
  try {
    await db.query('UPDATE Categories SET name=?,description=?,parent_id=?,image_url=? WHERE category_id=?',
      [name, description||null, parent_id||null, image_url||null, req.params.id]);
    res.json({ success: true, message: 'Category updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/categories/:id (admin)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const [check] = await db.query('SELECT COUNT(*) AS cnt FROM Products WHERE category_id=?', [req.params.id]);
    if (check[0].cnt > 0)
      return res.status(400).json({ success: false, message: 'Cannot delete category with products' });
    await db.query('DELETE FROM Categories WHERE category_id=?', [req.params.id]);
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
