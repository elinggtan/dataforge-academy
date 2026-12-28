-- First look at any SQLite database (copy, then change table names). Nothing here changes data.
-- 1) Which tables are there?
SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name;
-- 2) Which columns and types does one table have?
PRAGMA table_info(orders);
-- 3) How many rows in each table? (one line per table, stacked with UNION ALL)
SELECT 'menu' AS table_name, COUNT(*) AS rows FROM menu
UNION ALL SELECT 'orders', COUNT(*) FROM orders
ORDER BY table_name;
-- 4) Look at a few columns only, in a fixed order
SELECT order_id, drink, amount_rm FROM orders ORDER BY order_id, item_no;
