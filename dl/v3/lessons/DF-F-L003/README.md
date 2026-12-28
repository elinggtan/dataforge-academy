# Three Sisters Cafe monthly-tab sales vs ledger (fictional)
- cafe_sales_register_2026.csv: one row per customer per item per month (office customers who pay a monthly tab). KL in MYR, SG in SGD. Never add MYR and SGD together.
- cafe_ledger_2026.csv: what the bookkeeper posted to the accounts (one row per outlet, period, account).
- item_account_mapping.csv: which account each item_code posts to. DISCOUNT is negative and posts to 4100 together with LATTE and MATCHA.
- customer_id keeps leading zeros (0101). July-December 2026 only.
