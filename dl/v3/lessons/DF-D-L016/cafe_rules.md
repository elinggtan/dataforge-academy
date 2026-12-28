# Cafe order checks (fictional)

K1_MISSING_PAYMENT payment_method blank; K2_UNKNOWN_ITEM item_id not in cafe_menu.csv; K3_AMOUNT_NE_QTY_X_PRICE amount_rm differs from qty x unit_price_rm (rounded to 2 decimals); K4_NON_POSITIVE_QTY qty <= 0; K5_DUPLICATE_RECEIPT_LINE same receipt_no and item_id as an earlier row_id (flag the later one). A row can break several rules.
