// ===========================================================
//  ລະບົບບັນທຶກລາຍຮັບ-ລາຍຈ່າຍ — ເຊີບເວີຫຼັກ (Express)
// ===========================================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware ພື້ນຖານ
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ===== ເສັ້ນທາງ API =====
app.use('/api/auth', require('./routes/auth'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/users', require('./routes/users'));
app.use('/api/permissions', require('./routes/permissions'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/budget', require('./routes/budget'));

// ===== ໃຫ້ບໍລິການໄຟລ໌ໜ້າເວັບ (Frontend / PWA) =====
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir));

// ໜ້າອື່ນໆທີ່ບໍ່ແມ່ນ API ໃຫ້ສົ່ງ index.html (ຮອງຮັບ SPA)
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

// ===== ຈັດການ error ທີ່ບໍ່ໄດ້ຄາດໄວ້ =====
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'ເກີດຂໍ້ຜິດພາດໃນເຊີບເວີ' });
});

app.listen(PORT, () => {
  console.log('===========================================');
  console.log('  ລະບົບບັນທຶກລາຍຮັບ-ລາຍຈ່າຍ');
  console.log(`  🚀 ເຊີບເວີເຮັດວຽກຢູ່ທີ່ http://localhost:${PORT}`);
  console.log('===========================================');
});
