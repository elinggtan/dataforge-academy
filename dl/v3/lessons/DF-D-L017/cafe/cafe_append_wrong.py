#!/usr/bin/env python3
"""WRONG WAY (for comparison only, DF-D-L017). Appends every CSV every time it runs.
Usage:  python cafe_append_wrong.py EXPORTS_FOLDER OUTPUT_CSV
Run it twice on a practice copy and watch the row count and total double."""
import csv, sys
from decimal import Decimal
from pathlib import Path

exports, out = Path(sys.argv[1]), Path(sys.argv[2])
new_file = not out.exists()
with open(out, "a", newline="", encoding="utf-8") as f:          # "a" = append to the end, every run
    w = csv.writer(f, lineterminator="\n")
    if new_file:
        w.writerow(["order_id", "line_no", "drink", "amount_rm"])
    for p in sorted(exports.glob("*.csv")):                       # no memory of what was loaded before
        with open(p, newline="", encoding="utf-8-sig") as src:
            for r in csv.DictReader(src):
                w.writerow([r["order_id"], r["line_no"], r["drink"], r["amount_rm"].replace(",", "")])
with open(out, newline="", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))
print(f"rows_in_output={len(rows)} total_rm={sum(Decimal(r['amount_rm']) for r in rows):.2f}")
