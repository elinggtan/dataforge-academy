# Menu price change checks (fictional)

Open month = the latest effective month in the batch. C1_UNKNOWN_ITEM item_id not in cafe_menu.csv; C2_CHANGE_OVER_20_PCT new_value more than 20% above or below old_value; C3_MISSING_APPROVAL approved_by blank; C4_OLD_PRICE_MISMATCH old_value differs from cafe_menu.price_rm; C5_BACKDATED_BEFORE_OPEN_MONTH effective_date before the first day of the open month. A row can break several rules; check C2 and C4 only when the item is known.
