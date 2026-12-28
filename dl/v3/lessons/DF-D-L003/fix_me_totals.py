# fix_me_totals.py  (DF-D-L003-T04)
# Goal: for each drink, total cups and revenue (RM), biggest revenue first.
# This script has 3 bugs. Run it, read the last line of each error, fix one thing at a time.
import csv
from decimal import Decimal

with open("cafe_orders_week.csv", encoding="utf-8", newline="") as f:
    rows = list(csv.DictReader(f))

totals = {}
for r in rows:
    totals[r["drink"]][0] += r["qty"]                                  # bug 1 and bug 2 are on this line
    totals[r["drink"]][1] += int(r["qty"]) * Decimal(r["unit_price_rm"])

result = []
for drink in totals:
    result.append([drink, totals[drink][0], f"{totals[drink][1]:.2f}"])

result = sorted(result, key=lambda x: x[2], reverse=True)               # bug 3 is on this line
for line in result:
    print(line)
