// ເສັ້ນທາງ: ໜ້າຫຼັກ ແລະ ລາຍງານ (Dashboard & Reports)
const express = require('express');
const pool = require('../config/database');
const { authenticate, requirePermission } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// ສ້າງເງື່ອນໄຂ scope: admin ເຫັນທຸກຄົນ, user ເຫັນສະເພາະຕົນເອງ
function scope(req, params) {
  if (req.user.role === 'admin') return '';
  params.push(req.user.id);
  return ' AND t.user_id = ?';
}

// GET /api/dashboard/summary — ສະຫຼຸບລາຍຮັບ/ລາຍຈ່າຍ/ຍອດເຫຼືອ
router.get('/summary', requirePermission('dashboard', 'view'), async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    const params = [];
    let dateSql = '';
    if (start_date) { dateSql += ' AND t.transaction_date >= ?'; params.push(start_date); }
    if (end_date) { dateSql += ' AND t.transaction_date <= ?'; params.push(end_date); }
    const scopeSql = scope(req, params);

    const [rows] = await pool.query(
      `SELECT
         SUM(CASE WHEN t.type = 'income'  THEN t.amount ELSE 0 END) AS total_income,
         SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END) AS total_expense,
         COUNT(*) AS total_count
       FROM transactions t
       WHERE 1=1${dateSql}${scopeSql}`,
      params
    );

    const income = Number(rows[0].total_income || 0);
    const expense = Number(rows[0].total_expense || 0);
    res.json({
      total_income: income,
      total_expense: expense,
      balance: income - expense,
      total_count: Number(rows[0].total_count || 0)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// GET /api/dashboard/monthly — ສະຫຼຸບແຍກຕາມເດືອນ (12 ເດືອນຫຼ້າສຸດ)
router.get('/monthly', requirePermission('dashboard', 'view'), async (req, res) => {
  try {
    const params = [];
    const scopeSql = scope(req, params);
    const [rows] = await pool.query(
      `SELECT DATE_FORMAT(t.transaction_date, '%Y-%m') AS month,
              SUM(CASE WHEN t.type = 'income'  THEN t.amount ELSE 0 END) AS income,
              SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END) AS expense
         FROM transactions t
        WHERE t.transaction_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)${scopeSql}
        GROUP BY month
        ORDER BY month`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// GET /api/dashboard/by-category — ສະຫຼຸບແຍກຕາມໝວດໝູ່
router.get('/by-category', requirePermission('dashboard', 'view'), async (req, res) => {
  try {
    const { type, start_date, end_date } = req.query;
    const params = [];
    let sql = `SELECT c.name_lao, c.color, c.icon, t.type,
                      SUM(t.amount) AS total
                 FROM transactions t
                 LEFT JOIN categories c ON c.id = t.category_id
                WHERE 1=1`;
    if (type) { sql += ' AND t.type = ?'; params.push(type); }
    if (start_date) { sql += ' AND t.transaction_date >= ?'; params.push(start_date); }
    if (end_date) { sql += ' AND t.transaction_date <= ?'; params.push(end_date); }
    sql += scope(req, params);
    sql += ' GROUP BY t.category_id, c.name_lao, c.color, c.icon, t.type ORDER BY total DESC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// GET /api/dashboard/recent — ລາຍການຫຼ້າສຸດ (5 ລາຍການ)
router.get('/recent', requirePermission('dashboard', 'view'), async (req, res) => {
  try {
    const params = [];
    const scopeSql = scope(req, params);
    const [rows] = await pool.query(
      `SELECT t.*, c.name_lao AS category_name, c.icon AS category_icon, c.color AS category_color
         FROM transactions t
         LEFT JOIN categories c ON c.id = t.category_id
        WHERE 1=1${scopeSql}
        ORDER BY t.transaction_date DESC, t.id DESC
        LIMIT 5`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

module.exports = router;
