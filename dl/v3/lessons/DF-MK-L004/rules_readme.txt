Matcha Week (C-0425) conversion rules for this exercise (fictional):
1. Attribution window: an order counts only if order_date is 0-7 days after click_date (same day = 0).
2. One order_id = one order. A repeated row with the same order_id is a tracking duplicate.
3. An order whose session_id is not in sessions.csv cannot be attributed yet: keep it on a to-check list.
4. Placed = any status. Paid = status Paid only.
5. sessions.csv is a sample of 16 landing-page visits, not all 315 clicks.
