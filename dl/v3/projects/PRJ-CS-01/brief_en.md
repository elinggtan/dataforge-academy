**From:** Farah Idris, Customer Service Team Lead, Lantern Bay Goods (fictional)
**To:** Analytics
**Subject:** Backlog still high after a busy week

Hi,

We closed a lot of tickets this week (23-29 Nov 2026), but the dashboard still shows 70 open tickets on Sunday night.

I need to know the real backlog before Monday's stand-up.

Please use backlog_opening_2026-11-22.csv (last week's signed-off list), ticket_events_2026-W48.csv (every created, closed, reopened and merged event) and open_view_export_2026-11-29.csv (what the dashboard counts).
Treat the event log as the source of truth for status; the export is only what the dashboard shows.

Rules:
- The week runs from Monday 23 Nov 00:00 to Sunday 29 Nov 23:59 (Malaysia time). Ignore events outside it.
- A reopened ticket counts again as open work. It is not a new ticket.
- A merged ticket is no longer open work.
- Internal QA test tickets (customer_id starting with TEST) are not customer work. Leave them out of every count.
- If the same event appears twice, count it once.
- Age = days from the ticket's created date to 29 Nov 2026 (dates only, ignore the time).

I need (1) a backlog bridge: opening + created + reopened - closed - merged = closing, next to the dashboard count;
(2) the clean list of open tickets with their age in days and an age bucket (0-2, 3-7, 8-14, 15+);
(3) every difference between the event log and the export, with a reason.

A short reply I can read on my phone would help too.

Thanks,
Farah
