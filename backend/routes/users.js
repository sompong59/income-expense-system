// ເສັ້ນທາງ: ຈັດການຜູ້ໃຊ້ (Users) — ສະເພາະ admin
const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, requireAdmin);

// GET /api/users — ລາຍຊື່ຜູ້ໃຊ້ທັງໝົດ
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, username, full_name, role, is_active, created_at FROM users ORDER BY id'
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// POST /api/users — ເພີ່ມຜູ້ໃຊ້ໃໝ່
router.post('/', async (req, res) => {
  try {
    const { username, password, full_name, role } = req.body;
    if (!username || !password || !full_name) {
      return res.status(400).json({ message: 'ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບ' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'ລະຫັດຜ່ານຕ້ອງຍາວຢ່າງໜ້ອຍ 6 ຕົວ' });
    }

    const [exist] = await pool.query('SELECT id FROM users WHERE username = ?', [username]);
    if (exist.length > 0) {
      return res.status(409).json({ message: 'ຊື່ຜູ້ໃຊ້ນີ້ມີຢູ່ແລ້ວ' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)',
      [username, hash, full_name, role === 'admin' ? 'admin' : 'user']
    );

    // ສ້າງ record ສິດເລີ່ມຕົ້ນ (ທັງໝົດ = 0) ໃຫ້ທຸກເມນູທີ່ບໍ່ແມ່ນ admin_only
    const [menus] = await pool.query('SELECT id FROM menus WHERE admin_only = 0');
    for (const m of menus) {
      await pool.query(
        'INSERT INTO user_permissions (user_id, menu_id) VALUES (?, ?)',
        [result.insertId, m.id]
      );
    }

    res.status(201).json({ id: result.insertId, message: 'ເພີ່ມຜູ້ໃຊ້ສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// PUT /api/users/:id — ແກ້ໄຂຂໍ້ມູນຜູ້ໃຊ້
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, role, is_active, password } = req.body;

    const fields = [];
    const params = [];
    if (full_name !== undefined) { fields.push('full_name = ?'); params.push(full_name); }
    if (role !== undefined) { fields.push('role = ?'); params.push(role === 'admin' ? 'admin' : 'user'); }
    if (is_active !== undefined) { fields.push('is_active = ?'); params.push(is_active ? 1 : 0); }
    if (password) {
      if (password.length < 6) {
        return res.status(400).json({ message: 'ລະຫັດຜ່ານຕ້ອງຍາວຢ່າງໜ້ອຍ 6 ຕົວ' });
      }
      const hash = await bcrypt.hash(password, 10);
      fields.push('password_hash = ?'); params.push(hash);
    }

    if (fields.length === 0) {
      return res.status(400).json({ message: 'ບໍ່ມີຂໍ້ມູນທີ່ຈະແກ້ໄຂ' });
    }
    params.push(id);
    await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
    res.json({ message: 'ແກ້ໄຂຜູ້ໃຊ້ສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// DELETE /api/users/:id — ລຶບຜູ້ໃຊ້
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (Number(id) === req.user.id) {
      return res.status(400).json({ message: 'ບໍ່ສາມາດລຶບບັນຊີຕົນເອງໄດ້' });
    }
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ບໍ່ພົບຜູ້ໃຊ້' });
    }
    res.json({ message: 'ລຶບຜູ້ໃຊ້ສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

module.exports = router;
