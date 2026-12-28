**From:** Hannah Okafor, Head of Sales Operations, Maple Orbit Group (fictional)
**To:** Analytics
**Subject:** Discounts above policy

Hi,

We think some reps give discounts above their limit without approval. Please check orders_2026.csv against
discount_policy.csv (a discount above the tier limit needs an approval_ref).

I need (1) every exception with a reason, (2) per rep: orders, total list amount, total discount given, and the
"leakage" = list amount x (discount% - limit%) for unapproved over-limit orders only. Also tell me if the file itself has problems.

Thanks,
Hannah

---
**Clarifications added in V3 (they do not change the reference answers):**
- All amounts are in USD. Round to 2 decimals only at the end.
- "Total discount given" = list_amount minus net_amount, using the net_amount in the file.
- An order that appears twice as an identical row is counted once.
- A discount equal to the limit is within policy; only a discount above the limit needs an approval_ref.
