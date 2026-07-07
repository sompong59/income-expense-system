// ເສັ້ນທາງ: ການເຂົ້າສູ່ລະບົບ (Authentication)
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { authenticate, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// ດຶງສິດ + ເມນູຂອງຜູ້ໃຊ້ (ໃຊ້ສ້າງເມນູຝັ່ງໜ້າເວັບ)
async function getUserMenus(user) {
  // admin ເຫັນທຸກເມນູ ແລະ ມີສິດເຕັມ
  if (user.role === 'admin') {
    const [menus] = await pool.query('SELECT * FROM menus ORDER BY sort_order');
    return menus.map((m) => ({
      menu_key: m.menu_key,
      name_lao: m.name_lao,
      icon: m.icon,
      can_view: 1, can_create: 1, can_edit: 1, can_delete: 1
    }));
  }

  // user ທົ່ວໄປ: ສະເພາະເມນູທີ່ມີ can_view = 1 ແລະ ບໍ່ແມ່ນ admin_only
  const [rows] = await pool.query(
    `SELECT m.menu_key, m.name_lao, m.icon,
            p.can_view, p.can_create, p.can_edit, p.can_delete
       FROM user_permissions p
       JOIN menus m ON m.id = p.menu_id
      WHERE p.user_id = ? AND p.can_view = 1 AND m.admin_only = 0
      ORDER BY m.sort_order`,
    [user.id]
  );
  return rows;
}

// POST /api/auth/login — ເຂົ້າສູ່ລະບົບ
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'ກະລຸນາປ້ອນຊື່ຜູ້ໃຊ້ ແລະ ລະຫັດຜ່ານ' });
    }

    const [rows] = await pool.query(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );
    if (rows.length === 0) {
      return res.status(401).json({ message: 'ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ' });
    }

    const user = rows[0];
    if (!user.is_active) {
      return res.status(403).json({ message: 'ບັນຊີນີ້ຖືກລະງັບການໃຊ້ງານ' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ message: 'ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const menus = await getUserMenus(user);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        role: user.role
      },
      menus
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// GET /api/auth/me — ຂໍ້ມູນຜູ້ໃຊ້ປັດຈຸບັນ + ເມນູ/ສິດ
router.get('/me', authenticate, async (req, res) => {
  const menus = await getUserMenus(req.user);
  res.json({ user: req.user, menus });
});

// POST /api/auth/change-password — ປ່ຽນລະຫັດຜ່ານຕົນເອງ
router.post('/change-password', authenticate, async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password) {
      return res.status(400).json({ message: 'ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບ' });
    }
    if (new_password.length < 6) {
      return res.status(400).json({ message: 'ລະຫັດຜ່ານໃໝ່ຕ້ອງຍາວຢ່າງໜ້ອຍ 6 ຕົວ' });
    }

    const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    const match = await bcrypt.compare(current_password, rows[0].password_hash);
    if (!match) {
      return res.status(400).json({ message: 'ລະຫັດຜ່ານປັດຈຸບັນບໍ່ຖືກຕ້ອງ' });
    }

    const hash = await bcrypt.hash(new_password, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
    res.json({ message: 'ປ່ຽນລະຫັດຜ່ານສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

module.exports = router;
