**From:** Tomas Lindqvist, Supply Chain Controller, Maple Orbit Group (fictional)
**To:** Analytics
**Subject:** Inventory turnover 2026 (re-run)

Hi,

Please calculate 2026 inventory turnover by category: COGS for Jan-Dec 2026 divided by average inventory value, where
average inventory = the average of the 13 month-end values from 31 Dec 2025 to 31 Dec 2026 (qty x unit cost).
Days on hand = 365 / turnover. Round turnover and days to 2 decimals.

Also list SKUs with no COGS in the last 6 months of 2026 (Jul-Dec) and anything odd in the files.
This is a new extract: the columns are in a different order and some unit costs changed during the year.

Thanks,
Tomas

---
**Clarifications:**
- Calculate days on hand from the unrounded turnover; round turnover and days only when you write them out.
- "No COGS in Jul-Dec" means the SKU is in skus.csv but has no COGS row for any month from 2026-07 to 2026-12.
- List slow movers in slow_movers.csv and file problems in issues.csv (do not repeat slow movers in issues.csv).
- Use the unit cost on each snapshot row (qty x unit cost of that row).
