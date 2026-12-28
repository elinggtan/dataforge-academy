**From:** Farah Lim, Growth Marketing Lead, Maple Orbit Pantry (fictional)
**To:** Marketing Analytics
**Subject:** November channel quality check

Hi,

Clicks look great on some channels, but I'm not sure the orders are good. Please check channel quality for November 2026 (1–30 Nov).

Files: ad_stats.csv (daily impressions, clicks and spend by campaign), campaign_map.csv (utm_campaign tag → campaign → channel), orders.csv and refunds.csv (shop exports) and finance_control.csv (Finance's November totals).

Rules:

1. Orders: count paid orders dated 1–30 Nov only. Cancelled orders do not count. Count each order_id once.

2. Net sales = gross_rm − discount_rm, minus refunds for those orders. Count each refund_id once. If a refund is bigger than the order's net value, count it only up to that value and flag it. Refunds for orders that are not in orders.csv: list them, do not subtract them.

3. Match orders to channels with utm_campaign and campaign_map.csv (ignore extra spaces and capital letters). Orders with a blank or unknown tag go to UNATTRIBUTED – please don't guess.

4. For each channel show spend, impressions, clicks, paid orders, net sales, CTR, CPC, conversion rate (orders ÷ clicks), net ROAS (net sales ÷ spend) and refund rate (orders with any refund ÷ paid orders). Work out every ratio from the channel totals, not by averaging daily or campaign ratios. If a denominator is zero, leave the cell blank and say why.

5. Add an ALL_CHANNELS row (attributed orders only) and an UNATTRIBUTED row.

This is a quality check, not an attribution study – please don't tell me a channel "caused" the sales.

Tell me about any problems in the files and check your totals against Finance's.

Thanks,

Farah
