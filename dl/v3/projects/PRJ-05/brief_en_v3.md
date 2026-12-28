**From:** Isabel Duarte, FP&A Manager, Maple Orbit Group (fictional)
**To:** Analytics
**Subject:** Budget vs actual to 2026-12

Hi,

Please compare year-to-date actuals with budget by cost centre for 2026-01 to 2026-12. The budget file has two versions
for some lines: use v2 (the approved version) only. Flag any cost centre whose variance is more than 10% AND more than
USD 5,000 in absolute terms. Actuals posted to cost centres that are not in cost_centres.csv should be listed separately,
not added to any cost centre.

Thanks,
Isabel

---
**Clarifications added in V3 (they do not change the reference answers):**
- Variance = actual minus budget (a positive number means over budget). Variance % = variance / budget x 100.
- "In absolute terms" applies to both tests: compare the size of the variance and of the variance %, ignoring the sign.
- List every cost centre in cost_centres.csv, flagged or not (flag = Y or N).
