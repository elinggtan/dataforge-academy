-- DataForge Academy | DF-A route 3 | SQLite dialect (tested with SQLite 3.45)
-- Input tables (all columns loaded as TEXT, exactly as in the CSV):
--   prev_raw(line_id, period, employee_id, pay_code, gross_aud)
--   curr_raw(line_id, period, employee_id, pay_code, gross_aud)
--   approved(period, employee_id, approved_gross_aud)
--   employees(employee_id, department, active_from, active_to)
-- Amounts converted to integer cents: CAST(ROUND(x*100) AS INTEGER).
-- SQL Server note: use TRIM() (2017+) or LTRIM(RTRIM()); RIGHT('0000'+id,4) instead of printf;
-- SQLite has no FULL OUTER JOIN before 3.39 - this file uses UNION of keys so it works on older versions too.

DROP VIEW IF EXISTS curr_norm;
CREATE VIEW curr_norm AS
SELECT TRIM(line_id) AS line_id, TRIM(period) AS period,
       printf('%04d', CAST(TRIM(employee_id) AS INTEGER)) AS employee_id,
       UPPER(TRIM(pay_code)) AS pay_code,
       CAST(ROUND(CAST(REPLACE(gross_aud, ',', '') AS REAL) * 100) AS INTEGER) AS cents
FROM curr_raw;

DROP VIEW IF EXISTS prev_norm;
CREATE VIEW prev_norm AS
SELECT TRIM(line_id) AS line_id, TRIM(period) AS period,
       printf('%04d', CAST(TRIM(employee_id) AS INTEGER)) AS employee_id,
       UPPER(TRIM(pay_code)) AS pay_code,
       CAST(ROUND(CAST(REPLACE(gross_aud, ',', '') AS REAL) * 100) AS INTEGER) AS cents
FROM prev_raw;

-- line_ids whose rows disagree -> quarantine
DROP VIEW IF EXISTS curr_conflict_ids;
CREATE VIEW curr_conflict_ids AS
SELECT line_id FROM (SELECT DISTINCT line_id, period, employee_id, pay_code, cents FROM curr_norm)
GROUP BY line_id HAVING COUNT(*) > 1;

-- identical duplicates collapse with DISTINCT; conflicts removed
DROP VIEW IF EXISTS curr_clean;
CREATE VIEW curr_clean AS
SELECT DISTINCT line_id, period, employee_id, pay_code, cents FROM curr_norm
WHERE line_id NOT IN (SELECT line_id FROM curr_conflict_ids);

DROP VIEW IF EXISTS prev_conflict_ids;
CREATE VIEW prev_conflict_ids AS
SELECT line_id FROM (SELECT DISTINCT line_id, period, employee_id, pay_code, cents FROM prev_norm)
GROUP BY line_id HAVING COUNT(*) > 1;

DROP VIEW IF EXISTS prev_clean;
CREATE VIEW prev_clean AS
SELECT DISTINCT line_id, period, employee_id, pay_code, cents FROM prev_norm
WHERE line_id NOT IN (SELECT line_id FROM prev_conflict_ids);

DROP VIEW IF EXISTS appr_norm;
CREATE VIEW appr_norm AS
SELECT TRIM(period) AS period, printf('%04d', CAST(TRIM(employee_id) AS INTEGER)) AS employee_id,
       CAST(ROUND(CAST(REPLACE(approved_gross_aud, ',', '') AS REAL) * 100) AS INTEGER) AS cents
FROM approved;

-- Full outer join emulated: start from the union of every employee key, then LEFT JOIN each side.
DROP VIEW IF EXISTS recon;
CREATE VIEW recon AS
WITH keys AS (
  SELECT employee_id FROM prev_clean UNION SELECT employee_id FROM curr_clean
  UNION SELECT employee_id FROM appr_norm
  UNION SELECT printf('%04d', CAST(TRIM(employee_id) AS INTEGER)) FROM employees
),
cp AS (SELECT employee_id, SUM(cents) c FROM prev_clean GROUP BY employee_id),
cc AS (SELECT employee_id, SUM(cents) c FROM curr_clean GROUP BY employee_id),
ap AS (SELECT employee_id, cents c FROM appr_norm WHERE period = (SELECT MIN(period) FROM appr_norm)),
ac AS (SELECT employee_id, cents c FROM appr_norm WHERE period = (SELECT MAX(period) FROM appr_norm))
SELECT k.employee_id,
       CASE WHEN ap.c IS NULL AND ac.c IS NOT NULL THEN 'new_hire'
            WHEN ap.c IS NOT NULL AND ac.c IS NULL THEN 'leaver'
            WHEN ap.c IS NULL AND ac.c IS NULL THEN 'no_approval'
            ELSE 'retained' END AS status,
       COALESCE(ap.c,0) AS approved_previous_c,
       COALESCE(ac.c,0) AS approved_current_c,
       COALESCE(cp.c,0) AS cleaned_previous_c,
       COALESCE(cc.c,0) AS cleaned_current_c,
       COALESCE(cc.c,0) - COALESCE(ac.c,0) AS actual_minus_approved_c,
       COALESCE(ac.c,0) - COALESCE(ap.c,0) AS approved_change_c
FROM keys k
LEFT JOIN cp ON cp.employee_id = k.employee_id
LEFT JOIN cc ON cc.employee_id = k.employee_id
LEFT JOIN ap ON ap.employee_id = k.employee_id
LEFT JOIN ac ON ac.employee_id = k.employee_id;
