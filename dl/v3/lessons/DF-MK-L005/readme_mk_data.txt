Three Sisters Cafe - online shop marketing data (FICTIONAL, for practice only)
Export date: 16 Dec 2026, 09:00. Data covers 1-15 Dec 2026.

mk_campaigns.csv     one row per Campaign (推广活动): channel, start/end date, budget for the whole campaign.
mk_budget_plan.csv   planned daily spend by period. C-205 is a flat fee charged once on 1 Dec.
mk_daily_spend.csv   one row per Date + Campaign ID as exported from the ad platforms.
                     Known issues: TikTok (C-203) data for 15 Dec is not in this export yet (platform lag).
                     The export may contain repeated lines - check Date + Campaign ID.
                     For Email (C-205), "Impressions" = emails delivered, not ad views.
mk_orders.csv        shop orders 1-15 Dec. Campaign ID = shop's last-click tag (blank = no tag).
                     Amounts are in the order's own Currency. Status: Paid / Cancelled / Refunded / Partially Refunded.
mk_fx_rates.csv      practice exchange rate (fixed, fictional).
mk_platform_claims.csv  orders that each ad platform says it brought in (platform's own view).
pacing_draft.csv     a colleague's first draft of the budget pacing sheet (has mistakes on purpose).
