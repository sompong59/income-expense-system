-- ============================================================
--  ລະບົບບັນທຶກລາຍຮັບ-ລາຍຈ່າຍ (Income & Expense System)
--  ໂຄງສ້າງຖານຂໍ້ມູນ MySQL
-- ============================================================

CREATE DATABASE IF NOT EXISTS income_expense_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE income_expense_db;

-- ------------------------------------------------------------
--  ຕາຕະລາງ: ຜູ້ໃຊ້ງານ (users)
-- ------------------------------------------------------------
DROP TABLE IF EXISTS user_permissions;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS menus;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(100) NOT NULL,
  role          ENUM('admin','user') NOT NULL DEFAULT 'user',
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
--  ຕາຕະລາງ: ເມນູລະບົບ (menus)
--  ໃຊ້ສຳລັບກຳນົດສິດການເຂົ້າເຖິງແຕ່ລະໜ້າ
-- ------------------------------------------------------------
CREATE TABLE menus (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  menu_key   VARCHAR(50)  NOT NULL UNIQUE,   -- ກະແຈອ້າງອີງ (dashboard, transactions, ...)
  name_lao   VARCHAR(100) NOT NULL,          -- ຊື່ເມນູ (ພາສາລາວ)
  icon       VARCHAR(50)  NOT NULL,          -- ໄອຄອນ Font Awesome (ເຊັ່ນ fa-chart-line)
  sort_order INT          NOT NULL DEFAULT 0,
  admin_only TINYINT(1)   NOT NULL DEFAULT 0 -- ເມນູສຳລັບ admin ເທົ່ານັ້ນ
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
--  ຕາຕະລາງ: ສິດການເຂົ້າໃຊ້ງານຂອງຜູ້ໃຊ້ (user_permissions)
--  ກຳນົດໄດ້ວ່າ user ໃດ ເຫັນເມນູໃດ ແລະ ເຮັດຫຍັງໄດ້ແດ່
-- ------------------------------------------------------------
CREATE TABLE user_permissions (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  menu_id    INT NOT NULL,
  can_view   TINYINT(1) NOT NULL DEFAULT 0,
  can_create TINYINT(1) NOT NULL DEFAULT 0,
  can_edit   TINYINT(1) NOT NULL DEFAULT 0,
  can_delete TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY uq_user_menu (user_id, menu_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (menu_id) REFERENCES menus(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
--  ຕາຕະລາງ: ໝວດໝູ່ (categories)
-- ------------------------------------------------------------
CREATE TABLE categories (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name_lao   VARCHAR(100) NOT NULL,
  type       ENUM('income','expense') NOT NULL,
  icon       VARCHAR(50)  NOT NULL DEFAULT 'fa-tag',
  color      VARCHAR(20)  NOT NULL DEFAULT '#2563eb',
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
--  ຕາຕະລາງ: ລາຍການລາຍຮັບ-ລາຍຈ່າຍ (transactions)
-- ------------------------------------------------------------
CREATE TABLE transactions (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NOT NULL,
  category_id      INT NULL,
  type             ENUM('income','expense') NOT NULL,
  amount           DECIMAL(15,2) NOT NULL,
  description      VARCHAR(255) NULL,
  transaction_date DATE NOT NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)     REFERENCES users(id)      ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  INDEX idx_user_date (user_id, transaction_date),
  INDEX idx_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
--  ຂໍ້ມູນເລີ່ມຕົ້ນ (Seed Data)
-- ============================================================

-- ເມນູລະບົບ
INSERT INTO menus (menu_key, name_lao, icon, sort_order, admin_only) VALUES
  ('dashboard',    'ໜ້າຫຼັກ',          'fa-gauge-high',      1, 0),
  ('transactions', 'ລາຍຮັບ-ລາຍຈ່າຍ',   'fa-money-bill-wave', 2, 0),
  ('categories',   'ໝວດໝູ່',           'fa-tags',            3, 0),
  ('reports',      'ລາຍງານ',           'fa-chart-pie',       4, 0),
  ('users',        'ຈັດການຜູ້ໃຊ້',      'fa-users',           5, 1),
  ('permissions',  'ກຳນົດສິດ',          'fa-user-shield',     6, 1);

-- ຜູ້ໃຊ້ admin ເລີ່ມຕົ້ນ
-- username: admin | password: admin123
-- (password_hash ສ້າງດ້ວຍ bcrypt ໂດຍສະຄຣິບ seed.js — ຄ່ານີ້ເປັນ placeholder)
INSERT INTO users (username, password_hash, full_name, role, is_active) VALUES
  ('admin', '$2b$10$PLACEHOLDER', 'ຜູ້ດູແລລະບົບ', 'admin', 1);

-- ໝວດໝູ່ຕົວຢ່າງ
INSERT INTO categories (name_lao, type, icon, color) VALUES
  ('ເງິນເດືອນ',        'income',  'fa-sack-dollar',   '#16a34a'),
  ('ໂບນັດ',           'income',  'fa-gift',          '#22c55e'),
  ('ລາຍຮັບອື່ນໆ',      'income',  'fa-coins',         '#4ade80'),
  ('ອາຫານ',           'expense', 'fa-utensils',      '#ef4444'),
  ('ເດີນທາງ',          'expense', 'fa-car',           '#f97316'),
  ('ຄ່າທີ່ພັກ',         'expense', 'fa-house',         '#dc2626'),
  ('ບັນເທີງ',          'expense', 'fa-film',          '#a855f7'),
  ('ສຸຂະພາບ',          'expense', 'fa-heart-pulse',   '#ec4899'),
  ('ລາຍຈ່າຍອື່ນໆ',     'expense', 'fa-cart-shopping', '#64748b');
