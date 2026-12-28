-- cafe_lite: tiny practice database (fictional). Run in DB Browser for SQLite: Execute SQL tab.
CREATE TABLE menu (drink TEXT PRIMARY KEY, price_rm REAL);
CREATE TABLE orders (order_id TEXT, item_no INTEGER, customer TEXT, drink TEXT, amount_rm REAL, PRIMARY KEY (order_id, item_no));
INSERT INTO menu VALUES ('Latte', 8), ('Matcha', 10);
INSERT INTO orders VALUES ('A01', 1, 'Ana', 'Latte', 8), ('A01', 2, 'Ana', 'Matcha', 10), ('A02', 1, 'Mei', 'Matcha', 10);
