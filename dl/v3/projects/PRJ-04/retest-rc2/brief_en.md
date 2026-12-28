**From:** Ravi Menon, Accounts Payable Lead, Maple Orbit Group (fictional)
**To:** Analytics
**Subject:** Possible duplicate invoices (second extract)

Hi,

Audit asked us to check 2026 vendor invoices for duplicates before year end. Please look at ap_invoices_2026.csv and
report suspected duplicate pairs with the reason, using three tests: (1) same vendor, same invoice number and amount;
(2) same vendor and amount where the invoice numbers match once you ignore letters, spaces and dashes; (3) same vendor and
amount, different number, invoice dates no more than 3 days apart. Give me the total amount at risk (the later invoice of each pair).
This is a fresh extract from the AP system, so the columns are in a different order.

Thanks,
Ravi

---
**Clarifications:**
- Write each pair as earlier ap_id|later ap_id, ordered by invoice_date; if both have the same date, the smaller ap_id comes first.
- If a pair matches more than one test, report only the first test that matches (1, then 2, then 3).
