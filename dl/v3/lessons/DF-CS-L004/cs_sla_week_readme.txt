Weekly Resolution SLA - practice rules (FICTIONAL, for learning only)
每周解决时限 - 练习规则（虚构，只供练习）

Export: cs_sla_week.csv was exported on 2026-12-28 12:00. It lists tickets solved or still open this week,
so it can include a ticket created before the reporting week.
Gross Business Min = business minutes from Created At to Solved At (or to 12:00 cutoff if still Open),
counted with the same opening hours as DF-CS-L003 (cs_business_calendar.csv).

1. Resolution Target comes from cs_sla_rules.csv, matched on BOTH Channel and Priority.
2. Clock pause: only "Pending - Customer" time is subtracted (we were waiting for the customer).
   "Pending - Internal" (waiting for our own Finance or Warehouse team) is NOT subtracted.
   All pending periods in cs_pending_log.csv start and end inside opening hours on the same day,
   so their minutes = To - From.
3. Net Min = Gross Business Min - Pending - Customer minutes.
4. Met = Net Min <= Resolution Target. Breached = Net Min > target.
5. Still Open: if Net Min so far is already > target -> breached_open (late even though not solved).
   If not yet over target -> not_yet_due (we do not know yet; leave it out of the rate).
6. Not applicable (n_a): Category = Spam, Status = Merged, or Created At before 2026-12-21 00:00.
7. Met rate = Met / (Met + Breached + Breached Open). Always show the denominator.
These targets are invented for this course. They are not a contract or a law; do not use them
to say whether any real team is legally compliant.
