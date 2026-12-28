**From:** Daniel Lim, Customer Service Manager, Lantern Bay Goods (fictional)
**To:** Analytics
**Subject:** Customers say approved refunds have not arrived

Hi,

Several customers say their refund was approved but the money has not arrived, while Finance says refunds are paid.

Before we answer anyone, I need a reconciliation of the November refund requests.

Files: orders_oct-nov_2026.csv, refund_requests_nov_2026.csv (our CS tool) and refund_payouts_to_2026-12-05.csv (the payment processor, data up to 5 Dec 2026).

Rules:
- Match payouts to requests by request_id. If the order_id on a payout is different from the request, still match by request_id, but list it.
- Only payouts with payout_status Settled count as money paid. List every Failed payout.
- If the same payout row appears twice, count it once.
- approved_rm is the approved amount for Approved requests and 0 for Rejected or Pending Review requests.
- recon_status is OVERPAID if settled is more than approved; otherwise PENDING_REVIEW, REJECTED, PAID_IN_FULL (settled = approved), PARTIALLY_PAID (some paid) or APPROVED_NOT_PAID (nothing paid).
- outstanding_rm = approved minus settled, never below 0.
- If all Approved requests on one order add up to more than the order total, list the request that pushed it over (count the earliest request first).
- Two requests for the same order, reason and requested amount within 2 days are probably one customer submitting twice: list the later one, but keep it in the reconciliation.
- Money is in RM with 2 decimals.

I need (1) one row per request with approved, settled, outstanding and recon_status, (2) a summary by recon_status, and (3) a list of every exception.

Please also send a short reply I can forward to Finance, and a customer reply template for approved-but-unpaid refunds that does not promise a date we do not know.

Thanks,
Daniel
