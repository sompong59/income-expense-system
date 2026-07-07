// ການເຊື່ອມຕໍ່ຖານຂໍ້ມູນ MySQL (connection pool)
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'income_expense_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4_unicode_ci',
  dateStrings: true
});

// ກວດການເຊື່ອມຕໍ່ຕອນເລີ່ມລະບົບ
pool.getConnection()
  .then((conn) => {
    console.log('✅ ເຊື່ອມຕໍ່ຖານຂໍ້ມູນ MySQL ສຳເລັດ');
    conn.release();
  })
  .catch((err) => {
    console.error('❌ ເຊື່ອມຕໍ່ຖານຂໍ້ມູນບໍ່ສຳເລັດ:', err.message);
  });

module.exports = pool;
