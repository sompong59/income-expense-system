// ເສັ້ນທາງ: ໝວດໝູ່ (Categories)
const express = require('express');
const pool = require('../config/database');
const { authenticate, requirePermission } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/categories — ລາຍການໝວດໝູ່ທັງໝົດ
router.get('/', requirePermission('categories', 'view'), async (req, res) => {
  try {
    const { type } = req.query;
    let sql = 'SELECT * FROM categories';
    const params = [];
    if (type) { sql += ' WHERE type = ?'; params.push(type); }
    sql += ' ORDER BY type, name_lao';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// POST /api/categories — ເພີ່ມໝວດໝູ່
router.post('/', requirePermission('categories', 'create'), async (req, res) => {
  try {
    const { name_lao, type, icon, color } = req.body;
    if (!name_lao || !type) {
      return res.status(400).json({ message: 'ກະລຸນາປ້ອນຊື່ ແລະ ປະເພດ' });
    }
    const [result] = await pool.query(
      'INSERT INTO categories (name_lao, type, icon, color) VALUES (?, ?, ?, ?)',
      [name_lao, type, icon || 'fa-tag', color || '#2563eb']
    );
    res.status(201).json({ id: result.insertId, message: 'ເພີ່ມໝວດໝູ່ສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// PUT /api/categories/:id — ແກ້ໄຂໝວດໝູ່
router.put('/:id', requirePermission('categories', 'edit'), async (req, res) => {
  try {
    const { name_lao, type, icon, color } = req.body;
    const [result] = await pool.query(
      'UPDATE categories SET name_lao = ?, type = ?, icon = ?, color = ? WHERE id = ?',
      [name_lao, type, icon || 'fa-tag', color || '#2563eb', req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ບໍ່ພົບໝວດໝູ່' });
    }
    res.json({ message: 'ແກ້ໄຂໝວດໝູ່ສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// DELETE /api/categories/:id — ລຶບໝວດໝູ່
router.delete('/:id', requirePermission('categories', 'delete'), async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ບໍ່ພົບໝວດໝູ່' });
    }
    res.json({ message: 'ລຶບໝວດໝູ່ສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

module.exports = router;
