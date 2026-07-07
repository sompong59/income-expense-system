// ເສັ້ນທາງ: ລາຍຮັບ-ລາຍຈ່າຍ (Transactions)
const express = require('express');
const pool = require('../config/database');
const { authenticate, requirePermission } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/transactions — ລາຍການທັງໝົດ (ມີຕົວກອງ)
// admin ເຫັນຂອງທຸກຄົນ, user ເຫັນສະເພາະຂອງຕົນເອງ
router.get('/', requirePermission('transactions', 'view'), async (req, res) => {
  try {
    const { type, category_id, start_date, end_date, search } = req.query;
    const where = [];
    const params = [];

    if (req.user.role !== 'admin') {
      where.push('t.user_id = ?');
      params.push(req.user.id);
    }
    if (type) { where.push('t.type = ?'); params.push(type); }
    if (category_id) { where.push('t.category_id = ?'); params.push(category_id); }
    if (start_date) { where.push('t.transaction_date >= ?'); params.push(start_date); }
    if (end_date) { where.push('t.transaction_date <= ?'); params.push(end_date); }
    if (search) { where.push('t.description LIKE ?'); params.push(`%${search}%`); }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT t.*, c.name_lao AS category_name, c.icon AS category_icon,
              c.color AS category_color, u.full_name AS user_name
         FROM transactions t
         LEFT JOIN categories c ON c.id = t.category_id
         LEFT JOIN users u ON u.id = t.user_id
         ${whereSql}
         ORDER BY t.transaction_date DESC, t.id DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// POST /api/transactions — ເພີ່ມລາຍການ
router.post('/', requirePermission('transactions', 'create'), async (req, res) => {
  try {
    const { type, amount, category_id, description, transaction_date } = req.body;
    if (!type || !amount || !transaction_date) {
      return res.status(400).json({ message: 'ກະລຸນາປ້ອນຂໍ້ມູນທີ່ຈຳເປັນໃຫ້ຄົບ' });
    }
    if (!['income', 'expense'].includes(type)) {
      return res.status(400).json({ message: 'ປະເພດບໍ່ຖືກຕ້ອງ' });
    }
    if (Number(amount) <= 0) {
      return res.status(400).json({ message: 'ຈຳນວນເງິນຕ້ອງຫຼາຍກວ່າ 0' });
    }

    const [result] = await pool.query(
      `INSERT INTO transactions (user_id, category_id, type, amount, description, transaction_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, category_id || null, type, amount, description || null, transaction_date]
    );
    res.status(201).json({ id: result.insertId, message: 'ບັນທຶກລາຍການສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// PUT /api/transactions/:id — ແກ້ໄຂລາຍການ
router.put('/:id', requirePermission('transactions', 'edit'), async (req, res) => {
  try {
    const { id } = req.params;
    const { type, amount, category_id, description, transaction_date } = req.body;

    // user ແກ້ໄດ້ສະເພາະຂອງຕົນເອງ
    const ownership = req.user.role === 'admin' ? '' : ' AND user_id = ?';
    const checkParams = req.user.role === 'admin' ? [id] : [id, req.user.id];
    const [exist] = await pool.query(
      `SELECT id FROM transactions WHERE id = ?${ownership}`, checkParams
    );
    if (exist.length === 0) {
      return res.status(404).json({ message: 'ບໍ່ພົບລາຍການ ຫຼື ບໍ່ມີສິດ' });
    }

    await pool.query(
      `UPDATE transactions
          SET type = ?, amount = ?, category_id = ?, description = ?, transaction_date = ?
        WHERE id = ?`,
      [type, amount, category_id || null, description || null, transaction_date, id]
    );
    res.json({ message: 'ແກ້ໄຂລາຍການສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// DELETE /api/transactions/:id — ລຶບລາຍການ
router.delete('/:id', requirePermission('transactions', 'delete'), async (req, res) => {
  try {
    const { id } = req.params;
    const ownership = req.user.role === 'admin' ? '' : ' AND user_id = ?';
    const params = req.user.role === 'admin' ? [id] : [id, req.user.id];
    const [result] = await pool.query(
      `DELETE FROM transactions WHERE id = ?${ownership}`, params
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ບໍ່ພົບລາຍການ ຫຼື ບໍ່ມີສິດ' });
    }
    res.json({ message: 'ລຶບລາຍການສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

module.exports = router;
