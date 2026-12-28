Fictional cafe chain, weekly sales in RM (whole ringgit). W01 and W02 are two teaching weeks.
branch_id is 3-digit text (keep leading zeros, trim spaces). Same line_id with identical content counts once; same line_id with different content is quarantined.
Several item lines per branch, zero lines and refunds (negative) are allowed. Sum by week and branch first, then compare with confirmed.csv (branch managers' confirmed weekly sales).
The POS export cannot tell you whether cash was actually banked.
