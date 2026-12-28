-- recon_check.sql  (DF-D-L013, SQLite; fictional practice data only)
-- Independent SQL route for the cafe folders (cafe_demo / cafe_week).
-- 1. DB Browser for SQLite: New Database -> File > Import > Table from CSV file...
--    import previous.csv as table previous, current.csv as current, confirmed.csv as confirmed
--    (tick "Column names in first line"; keep every column as TEXT).
-- 2. Execute SQL tab -> paste this file -> Execute all (F5).
-- If your weeks are not W01 / W02, change the two week values in outlet_recon (marked <<<).
DROP VIEW IF EXISTS lines_norm;
DROP VIEW IF EXISTS lines_clean;
DROP VIEW IF EXISTS conf_norm;
DROP VIEW IF EXISTS outlet_recon;

CREATE VIEW lines_norm AS
SELECT 'previous' AS src, TRIM(line_id) AS line_id, TRIM(week) AS week,
       printf('%03d', CAST(TRIM(outlet_id) AS INTEGER)) AS outlet_id,      -- ' 2 ' -> '002'
       UPPER(TRIM(item_type)) AS item_type,
       CAST(ROUND(CAST(REPLACE(amount_rm, ',', '') AS REAL) * 100) AS INTEGER) AS cents
FROM previous
UNION ALL
SELECT 'current', TRIM(line_id), TRIM(week), printf('%03d', CAST(TRIM(outlet_id) AS INTEGER)),
       UPPER(TRIM(item_type)), CAST(ROUND(CAST(REPLACE(amount_rm, ',', '') AS REAL) * 100) AS INTEGER)
FROM current;

-- exact duplicates count once (DISTINCT); a line_id that still has 2+ versions is quarantined
CREATE VIEW lines_clean AS
WITH d AS (SELECT DISTINCT src, line_id, week, outlet_id, item_type, cents FROM lines_norm),
     conflict AS (SELECT src, line_id FROM d GROUP BY src, line_id HAVING COUNT(*) > 1)
SELECT d.* FROM d
WHERE NOT EXISTS (SELECT 1 FROM conflict c WHERE c.src = d.src AND c.line_id = d.line_id);

CREATE VIEW conf_norm AS
SELECT TRIM(week) AS week, printf('%03d', CAST(TRIM(outlet_id) AS INTEGER)) AS outlet_id,
       CAST(ROUND(CAST(REPLACE(confirmed_rm, ',', '') AS REAL) * 100) AS INTEGER) AS cents
FROM confirmed;

CREATE VIEW outlet_recon AS
WITH ids AS (SELECT outlet_id FROM lines_clean UNION SELECT outlet_id FROM conf_norm),
t AS (
  SELECT i.outlet_id,
    (SELECT SUM(cents) FROM conf_norm   WHERE outlet_id = i.outlet_id AND week = 'W01') AS ap_prev,   -- <<< previous week
    (SELECT SUM(cents) FROM conf_norm   WHERE outlet_id = i.outlet_id AND week = 'W02') AS ap_curr,   -- <<< current week
    COALESCE((SELECT SUM(cents) FROM lines_clean WHERE outlet_id = i.outlet_id AND src = 'previous'), 0) AS cl_prev,
    COALESCE((SELECT SUM(cents) FROM lines_clean WHERE outlet_id = i.outlet_id AND src = 'current'), 0) AS cl_curr
  FROM ids i)
SELECT outlet_id, cl_prev, cl_curr,
       COALESCE(ap_curr, 0) - COALESCE(ap_prev, 0) AS change_c,
       (cl_curr - cl_prev) - (COALESCE(ap_curr, 0) - COALESCE(ap_prev, 0)) AS diff_c,
       CASE WHEN ap_prev IS NULL AND ap_curr IS NOT NULL THEN 'new_outlet'     -- status first ...
            WHEN ap_prev IS NOT NULL AND ap_curr IS NULL THEN 'closed'
            ELSE 'continuing' END AS status                                    -- ... COALESCE only in the numbers
FROM t;

-- outlet table
SELECT outlet_id, cl_prev / 100.0 AS cleaned_previous, cl_curr / 100.0 AS cleaned_current,
       change_c / 100.0 AS confirmed_change, diff_c / 100.0 AS actual_minus_confirmed, status
FROM outlet_recon ORDER BY outlet_id;

-- status summary (compare with status_summary.csv from recon_pandas.py)
SELECT status, COUNT(*) AS outlets, SUM(change_c) / 100.0 AS confirmed_change
FROM outlet_recon GROUP BY status ORDER BY status;
