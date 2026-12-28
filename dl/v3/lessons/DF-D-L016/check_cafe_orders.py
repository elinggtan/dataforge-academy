# DF-D-L016 check_cafe_orders.py  (practice copy; fictional cafe data)
# Usage:  py check_cafe_orders.py cafe_orders_batch1.csv
# One rule = one True/False column. A row can break several rules.
# Writes output/exceptions_<batch>.csv and output/summary_<batch>.csv
# via temporary files; never edits the input, never deletes old outputs.
import os, sys
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
import pandas as pd

batch = Path(sys.argv[1] if len(sys.argv) > 1 else "cafe_orders_batch1.csv")
orders = pd.read_csv(batch, dtype=str, keep_default_na=False)
menu = set(pd.read_csv("cafe_menu.csv", dtype=str)["item_id"])

def sen(text):                       # money text -> whole sen (RM 0.01)
    return int(Decimal(text).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP) * 100)

expected = [sen(str(Decimal(q) * Decimal(p))) for q, p in zip(orders["qty"], orders["unit_price_rm"])]
actual = [sen(a) for a in orders["amount_rm"]]

rules = {
    "K1_MISSING_PAYMENT": orders["payment_method"].str.strip() == "",
    "K2_UNKNOWN_ITEM": ~orders["item_id"].isin(menu),
    "K3_AMOUNT_NE_QTY_X_PRICE": pd.Series(expected, index=orders.index) != pd.Series(actual, index=orders.index),
    "K4_NON_POSITIVE_QTY": pd.to_numeric(orders["qty"]) <= 0,
    "K5_DUPLICATE_RECEIPT_LINE": orders.sort_values("row_id")
                                       .duplicated(["receipt_no", "item_id"], keep="first")
                                       .reindex(orders.index),
}
exceptions = pd.concat([pd.DataFrame({"row_id": orders.loc[m, "row_id"], "rule": r}) for r, m in rules.items()])
exceptions = exceptions.sort_values(["row_id", "rule"])
summary = pd.DataFrame({"rule": list(rules), "failing_rows": [int(m.sum()) for m in rules.values()]})
print(summary.to_string(index=False))

out_dir = Path("output"); out_dir.mkdir(exist_ok=True)
for name, df in [("exceptions", exceptions), ("summary", summary)]:
    out = out_dir / f"{name}_{batch.stem}.csv"
    tmp = out.with_suffix(".tmp")
    df.to_csv(tmp, index=False)
    if len(pd.read_csv(tmp)) != len(df):
        raise SystemExit(f"STOP: {tmp} did not re-read correctly; old {out.name} kept.")
    os.replace(tmp, out)
    print("Wrote", out)
