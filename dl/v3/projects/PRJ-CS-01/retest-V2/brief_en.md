**From:** Farah Idris, Customer Service Team Lead, Lantern Bay Goods (fictional)
**To:** Analytics
**Subject:** Backlog check for 7-13 Dec - new tool export

Hi,

Same request as last time, for the week 7-13 Dec 2026, but our new ticketing tool exports different files.

queue_start_06-12-2026.csv is last week's signed-off open list.
status_changes_W50.csv has one row for every status change: from_state and to_state.
live_queue_13-12-2026.csv is what the dashboard counts on Sunday night.

State codes: NEW = not created yet, OPN = open, PND = pending, HLD = on hold, SLV = solved, MRG = merged.
NEW to OPN is a new ticket; anything to SLV is a close; SLV back to an open state is a reopen; anything to MRG is a merge.
A change between OPN, PND and HLD does not open or close anything.
Dates are written day/month/year.

All other rules are the same: the status log is the source of truth, the week is Monday 7 Dec 00:00 to Sunday 13 Dec 23:59, test tickets (cust starting with TEST) are left out, duplicates count once, and age is counted to 13 Dec 2026.

Please send the same three files and a short reply.

Thanks,
Farah
