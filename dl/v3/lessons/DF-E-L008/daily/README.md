# Cafe coffee subscription (fictional)

approved_plans.csv: one row per period per member - the monthly plan fee the owner approved (RM, whole ringgit).
charges_export.csv: one row per charge line exported from the till for December. A member can have several lines (PLAN, ADD_ON, REFUND).
Rules: member_id is text; trim spaces. If a line_id appears twice and the whole row is identical, count it once. Zero and negative lines are allowed.
