// ເສັ້ນທາງ: ກຳນົດສິດການເຂົ້າໃຊ້ (Permissions) — ສະເພາະ admin
const express = require('express');
const pool = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, requireAdmin);

// GET /api/permissions/:userId — ດຶງສິດຂອງຜູ້ໃຊ້ ພ້ອມລາຍຊື່ເມນູທັງໝົດ
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const [user] = await pool.query(
      'SELECT id, username, full_name, role FROM users WHERE id = ?',
      [userId]
    );
    if (user.length === 0) {
      return res.status(404).json({ message: 'ບໍ່ພົບຜູ້ໃຊ້' });
    }

    // ດຶງເມນູທີ່ບໍ່ແມ່ນ admin_only ພ້ອມສິດປັດຈຸບັນ (LEFT JOIN ເພື່ອໃຫ້ມີຄົບທຸກເມນູ)
    const [rows] = await pool.query(
      `SELECT m.id AS menu_id, m.menu_key, m.name_lao, m.icon,
              COALESCE(p.can_view, 0)   AS can_view,
              COALESCE(p.can_create, 0) AS can_create,
              COALESCE(p.can_edit, 0)   AS can_edit,
              COALESCE(p.can_delete, 0) AS can_delete
         FROM menus m
         LEFT JOIN user_permissions p
                ON p.menu_id = m.id AND p.user_id = ?
        WHERE m.admin_only = 0
        ORDER BY m.sort_order`,
      [userId]
    );

    res.json({ user: user[0], permissions: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// PUT /api/permissions/:userId — ບັນທຶກສິດຂອງຜູ້ໃຊ້ (ສົ່ງມາທັງຊຸດ)
router.put('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { permissions } = req.body; // [{ menu_id, can_view, can_create, can_edit, can_delete }, ...]

    if (!Array.isArray(permissions)) {
      return res.status(400).json({ message: 'ຮູບແບບຂໍ້ມູນສິດບໍ່ຖືກຕ້ອງ' });
    }

    for (const p of permissions) {
      await pool.query(
        `INSERT INTO user_permissions (user_id, menu_id, can_view, can_create, can_edit, can_delete)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           can_view = VALUES(can_view),
           can_create = VALUES(can_create),
           can_edit = VALUES(can_edit),
           can_delete = VALUES(can_delete)`,
        [
          userId, p.menu_id,
          p.can_view ? 1 : 0,
          p.can_create ? 1 : 0,
          p.can_edit ? 1 : 0,
          p.can_delete ? 1 : 0
        ]
      );
    }

    res.json({ message: 'ບັນທຶກສິດການເຂົ້າໃຊ້ສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

module.exports = router;
