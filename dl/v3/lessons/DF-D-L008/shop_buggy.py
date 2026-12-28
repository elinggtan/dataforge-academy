# DF-D-L008-T04 starter: this script has 3 bugs. Fix them; do not change the CSV.
import pandas as pd

shop = pd.read_csv("shop_orders.csv", dtype={"order_no": str})
big = shop[shop["voucher_pct"] >= 15 and shop["platform"] == "Shopee"]
big["gross_rm"] = big["qty"] * big["unit_price_rm"]
big["voucher_rm"] = big["gross_rm"] - big["paid_rm"]
print(big.groupby("Buyer")["voucher_rm"].sum())
