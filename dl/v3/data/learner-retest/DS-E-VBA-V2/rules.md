# Expense claim checks (fictional)

V1_NO_RECEIPT receipt_attached is not Y; V2_EXPENSE_AFTER_SUBMISSION expense_date later than submitted_date; V3_CATEGORY_NOT_ALLOWED category not on the Lists sheet (exact match); V4_AMOUNT_NOT_POSITIVE_NUMBER amount_spent blank, not a number with a dot as decimal separator, or <= 0; V5_SUBMITTED_AFTER_90_DAYS submitted more than 90 days after expense_date; V6_POSSIBLE_DUPLICATE same employee_id, expense_date, category and amount_spent as an earlier claim_id (flag the later one).
A claim can break several rules. Work on a copy of the Claims sheet, never on the original.
