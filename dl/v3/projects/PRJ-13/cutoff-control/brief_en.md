**From:** Henrik Nilsen, Treasury Manager, Maple Orbit Group (fictional)
**To:** Analytics
**Subject:** AP aging at 2026-12-31 (cut-off practice file)

Hi,

Before the full file, please run this small practice file. Build the AP aging at 2026-12-31: open balance per invoice = amount minus
payments made on or before 2026-12-31; keep invoices with a positive open balance. Bucket by days past due date: Current (not yet due),
1-30, 31-60, 61-90, 90+. Show totals by vendor and bucket and in total.

Cut-off rule (V3 clarification): a payment dated 2026-12-31 counts and reduces the open balance. A payment dated 2027-01-01 or later
does not count, even though it is already in payments.csv. Days past due = 2026-12-31 minus the due date; an invoice due on 2026-12-31 is
Current (0 days).

Thanks,
Henrik
