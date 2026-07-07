// ເສັ້ນທາງ: ປະຕິຖິນງົບລາຍເດືອນ (Budget)
// Logic: remaining ÷ daysLeft, ຫັກຈຳນວນຈິງທີ່ຈ່າຍ
const express = require('express');
const pool = require('../config/database');
const { authenticate, requirePermission } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/budget?year_month=YYYY-MM
router.get('/', requirePermission('budget', 'view'), async (req, res) => {
  try {
    const uid = req.user.id;
    const ym = req.query.year_month || new Date().toISOString().slice(0, 7);

    const [budgetRows] = await pool.query(
      'SELECT amount FROM monthly_budgets WHERE user_id = ? AND `year_month` = ?',
      [uid, ym]
    );
    const monthlyBudget = budgetRows.length ? Number(budgetRows[0].amount) : 0;

    // ດຶງວັນທີ + ຈຳນວນທີ່ຈ່າຍຈິງ
    const [paidRows] = await pool.query(
      "SELECT spend_date, amount FROM daily_spending WHERE user_id = ? AND DATE_FORMAT(spend_date, '%Y-%m') = ?",
      [uid, ym]
    );
    // Map: dateStr → amount ຈ່າຍຈິງ
    const paidMap = {};
    paidRows.forEach(r => {
      paidMap[String(r.spend_date).slice(0, 10)] = Number(r.amount);
    });

    const [year, month] = ym.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    const today = new Date().toISOString().slice(0, 10);

    let remaining = monthlyBudget;
    const days = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${ym}-${String(d).padStart(2, '0')}`;
      const daysLeft = daysInMonth - d + 1;
      const todayBudget = monthlyBudget > 0 ? Math.round(remaining / daysLeft) : 0;
      const isPast = dateStr < today;
      const isToday = dateStr === today;

      const hasPaid = dateStr in paidMap;
      const paidAmount = hasPaid ? paidMap[dateStr] : null;

      // ຫັກ remaining ຈາກຈຳນວນຈິງທີ່ຈ່າຍ
      if ((isPast || isToday) && hasPaid) {
        remaining -= paidAmount;
      }

      days.push({
        date: dateStr,
        day: d,
        budget: todayBudget,      // ງົບທີ່ຄວນຈ່າຍ (ຄຳນວນ)
        paid_amount: paidAmount,  // ຈຳນວນຈ່າຍຈິງ (null = ຍັງບໍ່ໄດ້ກົດ)
        is_past: isPast,
        is_today: isToday
      });
    }

    const totalPaidDays = days.filter(d => d.paid_amount !== null).length;
    const totalSpent = Math.round(monthlyBudget - remaining);

    res.json({
      year_month: ym,
      monthly_budget: monthlyBudget,
      days_in_month: daysInMonth,
      total_paid_days: totalPaidDays,
      total_spent: Math.max(0, totalSpent),
      remaining_budget: Math.round(remaining),
      days
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// PUT /api/budget/monthly
router.put('/monthly', requirePermission('budget', 'edit'), async (req, res) => {
  try {
    const { year_month, amount } = req.body;
    if (!year_month || !amount || Number(amount) <= 0)
      return res.status(400).json({ message: 'ກະລຸນາປ້ອນງົບໃຫ້ຖືກຕ້ອງ' });
    if (!/^\d{4}-\d{2}$/.test(year_month))
      return res.status(400).json({ message: 'ຮູບແບບເດືອນບໍ່ຖືກຕ້ອງ' });
    await pool.query(
      'INSERT INTO monthly_budgets (user_id, `year_month`, amount) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE amount = VALUES(amount)',
      [req.user.id, year_month, amount]
    );
    res.json({ message: 'ຕັ້ງງົບສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

// PUT /api/budget/daily — ບັນທຶກ/ອັບເດດ/ລຶບ ຈຳນວນຈ່າຍ
// body: { spend_date, amount } — amount = null ໝາຍເຖິງລຶບ (ຍົກເລີກການຈ່າຍ)
router.put('/daily', requirePermission('budget', 'create'), async (req, res) => {
  try {
    const { spend_date, amount } = req.body;
    if (!spend_date) return res.status(400).json({ message: 'ກະລຸນາສົ່ງວັນທີ' });

    if (amount === null || amount === undefined || amount === '') {
      // ລຶບ = ຍົກເລີກການຈ່າຍ
      await pool.query(
        'DELETE FROM daily_spending WHERE user_id = ? AND spend_date = ?',
        [req.user.id, spend_date]
      );
      return res.json({ message: 'ຍົກເລີກການຈ່າຍສຳເລັດ' });
    }

    const amountNum = Number(amount);
    if (isNaN(amountNum) || amountNum < 0)
      return res.status(400).json({ message: 'ຈຳນວນເງິນບໍ່ຖືກຕ້ອງ' });

    await pool.query(
      'INSERT INTO daily_spending (user_id, spend_date, amount) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE amount = VALUES(amount)',
      [req.user.id, spend_date, amountNum]
    );
    res.json({ message: 'ບັນທຶກການຈ່າຍສຳເລັດ' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
  }
});

module.exports = router;