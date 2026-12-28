# DS-D-PY (fictional, clean)

Clean copies of the business tables of DS-MAIN-LITE (Maple Orbit, fictional). Use these for learning pandas; the learner DS-MAIN-LITE copy contains injected problems that DF-D-L011 and DF-D-L016 deal with.

- IDs are text: read with `dtype=str` (employee_id has leading zeros).
- Amounts are in local currency (`currency` column; JPY has no decimals).
- `order_ts_utc` is UTC; lessons that group by month say whether they use the UTC date.
- `discount_pct` is a percentage (10 = 10%).
