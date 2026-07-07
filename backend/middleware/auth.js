// Middleware ກວດສອບ Token (JWT) ແລະ ສິດການເຂົ້າໃຊ້
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';

// ກວດສອບວ່າຜູ້ໃຊ້ login ແລ້ວ (ມີ token ທີ່ຖືກຕ້ອງ)
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'ກະລຸນາເຂົ້າສູ່ລະບົບກ່ອນ' });
    }

    const payload = jwt.verify(token, JWT_SECRET);

    // ດຶງຂໍ້ມູນຜູ້ໃຊ້ປັດຈຸບັນ (ກວດວ່າຍັງເຄື່ອນໄຫວຢູ່)
    const [rows] = await pool.query(
      'SELECT id, username, full_name, role, is_active FROM users WHERE id = ?',
      [payload.id]
    );
    if (rows.length === 0 || !rows[0].is_active) {
      return res.status(401).json({ message: 'ບັນຊີຖືກລະງັບ ຫຼື ບໍ່ມີຢູ່' });
    }

    req.user = rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token ບໍ່ຖືກຕ້ອງ ຫຼື ໝົດອາຍຸ' });
  }
}

// ອະນຸຍາດສະເພາະ admin
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'ສະເພາະຜູ້ດູແລລະບົບເທົ່ານັ້ນ' });
  }
  next();
}

// ກວດສິດແບບລະອຽດ ຕໍ່ເມນູ ແລະ ການກະທຳ (view/create/edit/delete)
// admin ມີສິດທຸກຢ່າງສະເໝີ
function requirePermission(menuKey, action) {
  return async (req, res, next) => {
    if (req.user.role === 'admin') return next();

    const column = {
      view: 'can_view',
      create: 'can_create',
      edit: 'can_edit',
      delete: 'can_delete'
    }[action];

    if (!column) {
      return res.status(500).json({ message: 'ການກະທຳບໍ່ຖືກຕ້ອງ' });
    }

    const [rows] = await pool.query(
      `SELECT p.${column} AS allowed
         FROM user_permissions p
         JOIN menus m ON m.id = p.menu_id
        WHERE p.user_id = ? AND m.menu_key = ?`,
      [req.user.id, menuKey]
    );

    if (rows.length === 0 || rows[0].allowed !== 1) {
      return res.status(403).json({ message: 'ເຈົ້າບໍ່ມີສິດໃນການກະທຳນີ້' });
    }
    next();
  };
}

module.exports = { authenticate, requireAdmin, requirePermission, JWT_SECRET };
