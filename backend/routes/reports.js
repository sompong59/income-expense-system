// ເສັ້ນທາງ: ລາຍງານ (Reports) — ໃຊ້ສິດ 'reports'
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

// ສ້າງເງື່ອນໄຂວັນທີ
function dateFilter(req, params) {
  const { start_date, end_date } = req.query;
  let sql = '';
  if (start_date) { sql += ' AND t.transaction_date >= ?'; params.push(start_date); }
  if (end_date) { sql += ' AND t.transaction_date <= ?'; params.push(end_date); }
  return sql;
}

// GET /api/reports/summary — ສະຫຼຸບລາຍຮັບ/ລາຍຈ່າຍ/ຍອດເຫຼືອ ຕາມຊ່ວງວັນທີ
router.get('/summary', requirePermission('reports', 'view'), async (req, res) => {
  try {
    const params = [];
    const dateSql = dateFilter(req, params);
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

// GET /api/reports/by-category — ສະຫຼຸບແຍກຕາມໝວດໝູ່ (ລະບຸ type ໄດ້)
router.get('/by-category', requirePermission('reports', 'view'), async (req, res) => {
  try {
    const { type } = req.query;
    const params = [];
    let sql = `SELECT c.name_lao, c.color, c.icon, t.type,
                      SUM(t.amount) AS total, COUNT(*) AS count
                 FROM transactions t
                 LEFT JOIN categories c ON c.id = t.category_id
                WHERE 1=1`;
    if (type) { sql += ' AND t.type = ?'; params.push(type); }
    sql += dateFilter(req, params);
    sql += scope(req, params);
    sql += ' GROUP BY t.category_id, c.name_lao, c.color, c.icon, t.type ORDER BY total DESC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// GET /api/reports/by-month — ສະຫຼຸບແຍກຕາມເດືອນ ຕາມຊ່ວງວັນທີ
router.get('/by-month', requirePermission('reports', 'view'), async (req, res) => {
  try {
    const params = [];
    const dateSql = dateFilter(req, params);
    const scopeSql = scope(req, params);
    const [rows] = await pool.query(
      `SELECT DATE_FORMAT(t.transaction_date, '%Y-%m') AS month,
              SUM(CASE WHEN t.type = 'income'  THEN t.amount ELSE 0 END) AS income,
              SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END) AS expense
         FROM transactions t
        WHERE 1=1${dateSql}${scopeSql}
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

module.exports = router;
