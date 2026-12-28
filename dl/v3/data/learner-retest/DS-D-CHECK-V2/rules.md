# Rules (fictional AP and payroll checks)

Invoices: R1_MISSING_PO po_id blank; R2_UNKNOWN_VENDOR vendor_id not in vendors.csv; R3_AMOUNT_NE_QTY_X_PRICE invoice_amount_local differs from quantity_invoiced x unit_price_local (rounded to the currency's decimals); R4_DUE_BEFORE_INVOICE due_date earlier than invoice_date; R5_NON_POSITIVE_QUANTITY quantity_invoiced <= 0; R6_DUPLICATE_VENDOR_INVOICE_NO same vendor_id and vendor_invoice_no as an earlier invoice_id (flag the later one).

Payroll changes (open month 2026-09): P1_UNKNOWN_EMPLOYEE employee_id not in employee_current.csv; P2_CHANGE_OVER_20_PCT new_value more than 20% above or below old_value; P3_MISSING_APPROVAL approved_by blank; P4_OLD_VALUE_MISMATCH old_value differs from employee_current.base_annual_local; P5_BACKDATED_BEFORE_OPEN_MONTH effective_date before 2026-09-01. A row can break several rules; check P2 and P4 only when the employee is known.
