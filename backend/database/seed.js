// ===========================================================
//  ສະຄຣິບຕັ້ງຄ່າຖານຂໍ້ມູນເລີ່ມຕົ້ນ (Seed)
//  - ສ້າງຖານຂໍ້ມູນ ແລະ ຕາຕະລາງຈາກ schema.sql
//  - ສ້າງ hash ລະຫັດຜ່ານໃຫ້ admin (admin / admin123)
//
//  ການໃຊ້ງານ:  npm run seed
// ===========================================================
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function run() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  // ເຊື່ອມຕໍ່ MySQL (ບໍ່ລະບຸ database ເພື່ອໃຫ້ສ້າງ database ໄດ້)
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  console.log('📦 ກຳລັງສ້າງຖານຂໍ້ມູນ ແລະ ຕາຕະລາງ...');
  await connection.query(schemaSql);
  console.log('✅ ສ້າງໂຄງສ້າງຖານຂໍ້ມູນສຳເລັດ');

  // ສ້າງ hash ລະຫັດຜ່ານ admin ແລ້ວອັບເດດ
  const dbName = process.env.DB_NAME || 'income_expense_db';
  await connection.query(`USE \`${dbName}\``);
  const adminHash = await bcrypt.hash('admin123', 10);
  await connection.query(
    'UPDATE users SET password_hash = ? WHERE username = ?',
    [adminHash, 'admin']
  );
  console.log('✅ ຕັ້ງລະຫັດຜ່ານ admin ສຳເລັດ');

  console.log('\n===========================================');
  console.log('  ບັນຊີ admin ເລີ່ມຕົ້ນ:');
  console.log('  ຊື່ຜູ້ໃຊ້ (username): admin');
  console.log('  ລະຫັດຜ່ານ (password): admin123');
  console.log('  ⚠️  ກະລຸນາປ່ຽນລະຫັດຜ່ານຫຼັງ login ຄັ້ງທຳອິດ');
  console.log('===========================================');

  await connection.end();
  process.exit(0);
}

run().catch((err) => {
  console.error('❌ Seed ບໍ່ສຳເລັດ:', err.message);
  process.exit(1);
});
