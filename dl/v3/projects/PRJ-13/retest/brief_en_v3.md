**From:** Henrik Nilsen, Treasury Manager, Maple Orbit Group (fictional)
**To:** Analytics
**Subject:** AP aging at 2026-09-30

Hi,

Please build the AP aging at 2026-09-30: open balance per invoice = amount minus payments made on or before 2026-09-30; keep invoices with a
positive open balance. Bucket by days past due date: Current (not yet due), 1-30, 31-60, 61-90, 90+. Show totals by vendor and
bucket and in total. Invoices paid more than their amount, and invoices whose due date is before the invoice date, should be listed
as exceptions (age the latter from the invoice date instead).

Thanks,
Henrik

---
**Clarifications added in V3 (they do not change the reference answers):**
- Cut-off rule: a payment dated 2026-09-30 counts and reduces the open balance. A payment dated 2026-10-01 or later does not count, even though it is already in payments.csv.
- Days past due = 2026-09-30 minus the due date (or minus the invoice date for an invoice whose due date is before its invoice date). An invoice due on 2026-09-30 is Current (0 days); exactly 30 days past due is 1-30 and exactly 90 days is 61-90.
- An overpaid invoice (negative open balance) is listed as an exception and is not netted against other invoices.
