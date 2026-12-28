Kopi Tiga Cafe (fictional) - weekly takings check, W01 -> W02
Files: outlets.csv (one row per outlet), previous.csv and current.csv (one row per till export line, line_id),
confirmed.csv (one row per week per outlet: the total each outlet manager confirmed from the end-of-day report).
Rules: outlet_id is 3-digit text, trim spaces; identical rows with the same line_id count once (keep evidence);
same line_id with different content is quarantined; REFUND lines are negative and allowed; a 0 line is allowed.
All amounts RM, whole ringgit. All names and numbers are made up for practice.
