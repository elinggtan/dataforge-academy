**From:** Daniel Lim, Customer Service Manager, Lantern Bay Goods (fictional)
**To:** Analytics
**Subject:** December refunds - new case tool and processor statement

Hi,

Same reconciliation as November, for refund cases opened in December 2026, but the files now come from our new case tool and the processor's statement.

orders_export.csv has the orders, refund_cases.csv has one row per refund case, and processor_statement_to_06-01-2027.csv has every refund the processor sent up to 6 Jan 2027.

In the statement, the description holds the case and the order, for example REFUND RC-4xxx ORD 26xxxx, and result OK means settled while FAIL means failed.
decision is APPROVED, DECLINED or OPEN (still being reviewed), and decided_rm is the approved amount.
Dates are day/month/year, and amounts use a thousands comma; that is the file format, not an exception.

All other rules are the same as in November; use case_ref as request_id, order_no as order_id and decision as status.

Please send the same three files, a short reply and the customer template.

Thanks,
Daniel
