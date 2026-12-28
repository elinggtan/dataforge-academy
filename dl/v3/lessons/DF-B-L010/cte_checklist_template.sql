-- DF-B-L010 CTE check template (DataForge V3). Copy, rename the steps, keep the row-count checks.
-- Step names should say what one row means, e.g. per_member, per_branch.
WITH step1 AS (            -- one row per ______ (write the Grain here)
  SELECT key_col, group_col, SUM(amount_col) AS total
  FROM source_table
  WHERE type_col = 'KEEP_THIS_TYPE' AND date_col LIKE '2026-%'
  GROUP BY key_col, group_col
), step2 AS (              -- one row per group_col
  SELECT group_col, AVG(total) AS avg_total FROM step1 GROUP BY group_col
)
SELECT s1.key_col, s1.group_col, s1.total, CAST(ROUND(s2.avg_total) AS INTEGER) AS avg_total_rounded
FROM step1 s1 JOIN step2 s2 ON s2.group_col = s1.group_col
WHERE s1.total > s2.avg_total   -- compare with the unrounded average
ORDER BY s1.key_col;

-- Row-count log (run each line alone, write the number next to it):
-- SELECT COUNT(*) FROM step1;   -- expect: number of keys that have data      = ____
-- SELECT COUNT(*) FROM step2;   -- expect: one row per group                   = ____
-- final rows                    -- expect: fewer than step1, usually < half    = ____
-- Blank-date rule: NULLIF(end_date, '') IS NULL means "no end date yet".
