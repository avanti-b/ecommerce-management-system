const express = require('express');
const db      = require('../config/db');
const { auth }= require('../middleware/auth');

const router = express.Router();

// POST /api/reviews
router.post('/', auth, async (req, res) => {
  const { product_id, rating, title, body } = req.body;
  if (!product_id || !rating)
    return res.status(400).json({ success: false, message: 'product_id and rating required' });
  try {
    await db.query(
      'INSERT INTO Reviews (product_id, user_id, rating, title, body) VALUES (?,?,?,?,?)',
      [product_id, req.user.user_id, rating, title||null, body||null]);
    res.status(201).json({ success: true, message: 'Review submitted' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ success: false, message: 'You have already reviewed this product' });
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/reviews/:id (user can delete own)
router.delete('/:id', auth, async (req, res) => {
  try {
    const [[rev]] = await db.query('SELECT user_id FROM Reviews WHERE review_id=?', [req.params.id]);
    if (!rev) return res.status(404).json({ success: false, message: 'Review not found' });
    if (req.user.role !== 'admin' && rev.user_id !== req.user.user_id)
      return res.status(403).json({ success: false, message: 'Forbidden' });
    await db.query('DELETE FROM Reviews WHERE review_id=?', [req.params.id]);
    res.json({ success: true, message: 'Review deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
