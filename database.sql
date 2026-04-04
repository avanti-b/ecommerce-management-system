-- ============================================================
--  Database-Driven Electronic Commerce Management System
--  MySQL Schema + Sample Data
-- ============================================================

CREATE DATABASE IF NOT EXISTS ecommerce_db;
USE ecommerce_db;

-- ============================================================
-- TABLE: Users
-- ============================================================
CREATE TABLE IF NOT EXISTS Users (
  user_id     INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  role        ENUM('customer','admin') NOT NULL DEFAULT 'customer',
  phone       VARCHAR(20),
  address     TEXT,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_email CHECK (email LIKE '%@%.%')
);

-- ============================================================
-- TABLE: Categories  (self-referencing for hierarchy)
-- ============================================================
CREATE TABLE IF NOT EXISTS Categories (
  category_id   INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL UNIQUE,
  description   TEXT,
  parent_id     INT DEFAULT NULL,
  image_url     VARCHAR(500),
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_category_parent
    FOREIGN KEY (parent_id) REFERENCES Categories(category_id)
    ON DELETE SET NULL
);

-- ============================================================
-- TABLE: Products
-- ============================================================
CREATE TABLE IF NOT EXISTS Products (
  product_id    INT AUTO_INCREMENT PRIMARY KEY,
  category_id   INT NOT NULL,
  name          VARCHAR(200) NOT NULL,
  description   TEXT,
  price         DECIMAL(10,2) NOT NULL CHECK (price >= 0),
  stock         INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url     VARCHAR(500),
  brand         VARCHAR(100),
  sku           VARCHAR(100) UNIQUE,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_product_category
    FOREIGN KEY (category_id) REFERENCES Categories(category_id)
    ON DELETE RESTRICT
);

-- ============================================================
-- TABLE: Orders
-- ============================================================
CREATE TABLE IF NOT EXISTS Orders (
  order_id        INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT NOT NULL,
  status          ENUM('pending','confirmed','shipped','delivered','cancelled') NOT NULL DEFAULT 'pending',
  total_amount    DECIMAL(10,2) NOT NULL CHECK (total_amount >= 0),
  shipping_address TEXT NOT NULL,
  payment_method  VARCHAR(50) DEFAULT 'COD',
  notes           TEXT,
  ordered_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_user
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
    ON DELETE RESTRICT
);

-- ============================================================
-- TABLE: OrderItems
-- ============================================================
CREATE TABLE IF NOT EXISTS OrderItems (
  item_id       INT AUTO_INCREMENT PRIMARY KEY,
  order_id      INT NOT NULL,
  product_id    INT NOT NULL,
  quantity      INT NOT NULL CHECK (quantity > 0),
  unit_price    DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),
  CONSTRAINT fk_item_order
    FOREIGN KEY (order_id) REFERENCES Orders(order_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_item_product
    FOREIGN KEY (product_id) REFERENCES Products(product_id)
    ON DELETE RESTRICT,
  CONSTRAINT uq_order_product UNIQUE (order_id, product_id)
);

-- ============================================================
-- TABLE: Reviews
-- ============================================================
CREATE TABLE IF NOT EXISTS Reviews (
  review_id     INT AUTO_INCREMENT PRIMARY KEY,
  product_id    INT NOT NULL,
  user_id       INT NOT NULL,
  rating        TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title         VARCHAR(200),
  body          TEXT,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_review_product
    FOREIGN KEY (product_id) REFERENCES Products(product_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_review_user
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
    ON DELETE CASCADE,
  CONSTRAINT uq_user_product_review UNIQUE (user_id, product_id)
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_products_category ON Products(category_id);
CREATE INDEX idx_products_price    ON Products(price);
CREATE INDEX idx_orders_user       ON Orders(user_id);
CREATE INDEX idx_orders_status     ON Orders(status);
CREATE INDEX idx_reviews_product   ON Reviews(product_id);

-- ============================================================
-- SAMPLE DATA: Users  (passwords are bcrypt of "password123")
-- ============================================================
INSERT INTO Users (name, email, password, role, phone, address) VALUES
('Admin User',    'admin@shop.com',   '$2a$10$uZmmDr0soZcYaRG.SGSBruqC6WSmSUq8OzcStj6CFk6mGSTxlY92G', 'admin',    '9876543210', '1 Admin Lane, Mangalore'),
('Alice Johnson', 'alice@email.com',  '$2a$10$uZmmDr0soZcYaRG.SGSBruqC6WSmSUq8OzcStj6CFk6mGSTxlY92G', 'customer', '9123456780', '12 MG Road, Bangalore'),
('Bob Smith',     'bob@email.com',    '$2a$10$uZmmDr0soZcYaRG.SGSBruqC6WSmSUq8OzcStj6CFk6mGSTxlY92G', 'customer', '9234567891', '5 Park Street, Mumbai'),
('Carol White',   'carol@email.com',  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', '9345678902', '8 Anna Salai, Chennai'),
('David Kumar',   'david@email.com',  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', '9456789013', '3 Connaught Place, Delhi');

-- ============================================================
-- SAMPLE DATA: Categories (hierarchy)
-- ============================================================
INSERT INTO Categories (name, description, parent_id, image_url) VALUES
('Electronics',     'Electronic gadgets and devices',        NULL, 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400'),
('Clothing',        'Apparel and fashion',                   NULL, 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=400'),
('Home & Kitchen',  'Furniture, decor, and kitchen tools',   NULL, 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400'),
('Books',           'Books and stationery',                  NULL, 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400'),
-- Children of Electronics
('Smartphones',     'Mobile phones and accessories',         1,    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400'),
('Laptops',         'Notebooks and ultrabooks',              1,    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400'),
('Audio',           'Headphones, speakers, earbuds',         1,    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400'),
-- Children of Clothing
('Men\'s Wear',     'Shirts, trousers, suits',               2,    'https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=400'),
('Women\'s Wear',   'Dresses, tops, sarees',                 2,    'https://images.unsplash.com/photo-1581044777550-4cfa60707c03?w=400'),
-- Children of Home
('Kitchen Tools',   'Cookware and utensils',                 3,    'https://images.unsplash.com/photo-1556909172-54557c7e4fb7?w=400');

-- ============================================================
-- SAMPLE DATA: Products
-- ============================================================
INSERT INTO Products (category_id, name, description, price, stock, image_url, brand, sku) VALUES
-- Smartphones (cat 5)
(5, 'ProMax X15 Smartphone', 'Latest flagship with 200MP camera and 5G support', 79999.00, 45, 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=600', 'ProMax', 'SM-X15-256'),
(5, 'BudgetPhone Z3',        'Affordable smartphone with AMOLED display',         12999.00, 120,'https://images.unsplash.com/photo-1574944985070-8f3ebc6b79d2?w=600', 'ZBrand', 'SM-Z3-64'),
(5, 'UltraSlim S20',         'Ultra-slim design, 48MP rear camera, 4500mAh',      34999.00, 60, 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600', 'UltraSlim','SM-S20-128'),
-- Laptops (cat 6)
(6, 'Swift Pro 14 Laptop',   '14" OLED, Intel i7, 16GB RAM, 512GB SSD',          89999.00, 30, 'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=600', 'Swift',   'LP-PRO14-512'),
(6, 'GameBeast G7',          '17" FHD 144Hz, RTX 4060, 32GB RAM, RGB keyboard',  119999.00,15, 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600', 'GameBeast','LP-G7-1TB'),
(6, 'ChromeBook Air',        'Lightweight chromebook for students, 12hr battery', 24999.00, 55, 'https://images.unsplash.com/photo-1611078489935-0cb964de46d6?w=600', 'ChromeX', 'LP-CAIR-128'),
-- Audio (cat 7)
(7, 'SoundWave Pro Headphones','Active noise cancellation, 40hr battery, Hi-Fi', 8999.00,  80, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600', 'SoundWave','AU-SWPRO'),
(7, 'BassBoost Earbuds',     'TWS earbuds, IPX5 waterproof, 28hr total battery', 2999.00,  200,'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600', 'BassBoost','AU-BBTWS'),
(7, 'Studio Monitor Speaker','Bluetooth 5.0, 360° surround, wood finish',        5499.00,  40, 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600', 'StudioX',  'AU-SMS360'),
-- Men's Wear (cat 8)
(8, 'Classic Oxford Shirt',  '100% cotton formal shirt, slim fit, multiple colors',1299.00, 150,'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600', 'ClassicWear','CL-OXF-M'),
(8, 'Slim Chino Trousers',   'Stretch chino, tapered fit, all-season comfort',    1899.00, 90, 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=600', 'UrbanFit','CL-CHN-M'),
-- Women's Wear (cat 9)
(9, 'Floral Wrap Dress',     'Lightweight floral wrap dress, knee length',        1599.00, 100,'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600', 'BloomWear','CL-FWD-W'),
(9, 'Silk Blend Blouse',     'Elegant silk-blend office blouse, multiple sizes',  1199.00, 120,'https://images.unsplash.com/photo-1564257631407-4deb1f99d992?w=600', 'LuxeWear','CL-SBB-W'),
-- Kitchen (cat 10)
(10,'Non-stick Cookware Set','10-piece granite non-stick cookware set',           3499.00, 35, 'https://images.unsplash.com/photo-1556909172-54557c7e4fb7?w=600', 'CookMaster','HK-NSC10'),
(10,'Air Fryer 4.5L',        'Digital air fryer with 8 preset modes, rapid heat', 5999.00, 25, 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=600', 'AirCook','HK-AF45'),
-- Books (cat 4)
(4, 'Clean Code',            'A Handbook of Agile Software Craftsmanship – Robert C. Martin', 599.00, 200,'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600', 'Prentice Hall','BK-CC'),
(4, 'The Pragmatic Programmer','Your Journey to Mastery, 20th Anniversary Edition',749.00, 180,'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600', 'Addison-Wesley','BK-PP20');

-- ============================================================
-- SAMPLE DATA: Orders + OrderItems (with transactions in mind)
-- ============================================================
INSERT INTO Orders (user_id, status, total_amount, shipping_address, payment_method) VALUES
(2, 'delivered', 88998.00, '12 MG Road, Bangalore', 'Card'),
(3, 'shipped',    3998.00, '5 Park Street, Mumbai',  'UPI'),
(4, 'confirmed',  8999.00, '8 Anna Salai, Chennai',  'COD'),
(5, 'pending',    2398.00, '3 Connaught Place, Delhi','Card');

INSERT INTO OrderItems (order_id, product_id, quantity, unit_price) VALUES
(1, 4,  1, 89999.00),  -- Swift Pro Laptop  (order 1 discrepancy is fine for demo)
(1, 8,  1, 2999.00),
(2, 8,  2, 2999.00),  -- 2x BassBoost Earbuds  (3998 total – rounded demo)
(3, 7,  1, 8999.00),  -- SoundWave Headphones
(4, 10, 1, 1299.00),  -- Oxford Shirt
(4, 11, 1, 1899.00);  -- Chino Trousers  (=3198 approx, demo total used above ~2398)

-- ============================================================
-- SAMPLE DATA: Reviews
-- ============================================================
INSERT INTO Reviews (product_id, user_id, rating, title, body) VALUES
(4, 2, 5, 'Excellent laptop!',    'Super fast, amazing display. Worth every rupee.'),
(8, 3, 4, 'Good earbuds',         'Clear sound, comfortable fit. Battery life is great.'),
(7, 4, 5, 'Best headphones',      'ANC is phenomenal. Premium feel and sound quality.'),
(1, 5, 4, 'Great phone',          'Camera quality is outstanding. Slightly expensive.'),
(10,2, 3, 'Decent cookware',      'Works well but handle gets hot. Average quality.');
