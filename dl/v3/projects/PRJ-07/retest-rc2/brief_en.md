**From:** Mei Tanaka, Customer Success Director, Maple Orbit Group (fictional)
**To:** Analytics
**Subject:** Retention in 2026 (new CRM extract)

Hi,

For customers active on 31 Dec 2025, how many were still active on 31 Dec 2026 (logo retention), and what share of their
31 Dec 2025 MRR was still billed to the same customers on 31 Dec 2026 (net revenue retention, capped at what they had)?
Active on a date = start_date <= date and (end_date blank or end_date >= date). Ignore contracts whose end date is before the start
date, and count a contract that is an exact copy of another (same customer, dates and MRR) only once.
Some customers now have more than one contract, so add up MRR per customer before you compare the two dates.

Thanks,
Mei

---
**Clarifications:**
- "Capped" means: for each customer, count the 31 Dec 2026 MRR only up to that customer's 31 Dec 2025 MRR (upsell is not counted). Many teams call this GRR (gross revenue retention).
- In issues.csv, for an exact copy list the contract that appears later in the file.
