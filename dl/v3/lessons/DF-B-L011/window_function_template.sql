-- DF-B-L011 window-function template (DataForge V3).
-- Rule 1: aggregate to the right Grain first (one row per period / per person), check the row count.
-- Rule 2: add window columns beside it; the row count must not change.
WITH per_period AS (                 -- one row per period
  SELECT period_col, SUM(amount_col) AS period_total
  FROM source_table
  WHERE filter_col = 'X' AND date_col LIKE '2026-%'
  GROUP BY period_col
)
SELECT period_col, period_total,
       SUM(period_total) OVER (ORDER BY period_col ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       LAG(period_total) OVER (ORDER BY period_col) AS prev_total,               -- first row stays NULL, not 0
       period_total - LAG(period_total) OVER (ORDER BY period_col) AS change
FROM per_period ORDER BY period_col;

-- Top N per group: rank inside a CTE, filter outside (WHERE cannot see window functions).
WITH per_person AS (
  SELECT group_col, person_col, SUM(amount_col) AS total FROM source_table GROUP BY group_col, person_col
), ranked AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY group_col ORDER BY total DESC, person_col) AS rn FROM per_person
)
SELECT * FROM ranked WHERE rn <= 3 ORDER BY group_col, rn;
-- Checklist: [ ] intermediate rows = final rows  [ ] ROWS frame for running totals
--            [ ] second sort key for unique ranks  [ ] first LAG row is blank (NULL)
