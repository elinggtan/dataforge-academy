"""missing_check.py - DF-D-L011 reusable missing-value check (fictional practice data only).

Usage (Windows Command Prompt, in the folder that holds the CSV):
    python missing_check.py cafe_orders_messy.csv

Edit the three settings below for a new file. Nothing is written back to the CSV.
"""
import sys
import numpy as np
import pandas as pd

TOKENS = ["", "NA", "N/A", "n/a", "NULL", "-"]   # words that mean "not filled in"
KEEP_AS_VALUE = {"branch": ["NA"]}                # per column: tokens that are real values here (NA = Nilai)
DATE_COLUMNS = {"order_date": "%Y-%m-%d"}         # column -> the one date format you accept
NUMBER_COLUMNS = ["amount_text", "rating_text"]   # columns that should be numbers

path = sys.argv[1] if len(sys.argv) > 1 else "cafe_orders_messy.csv"
raw = pd.read_csv(path, dtype=str, keep_default_na=False)   # read everything as text, no default NA list
raw = raw.apply(lambda col: col.str.strip())                  # "  " becomes ""

clean = raw.copy()
for col in raw.columns:
    tokens = [t for t in TOKENS if t not in KEEP_AS_VALUE.get(col, [])]
    clean[col] = raw[col].replace(tokens, np.nan)

print("== missing per column")
print(clean.isna().sum().to_string())

for col, fmt in DATE_COLUMNS.items():
    if col not in clean.columns:
        continue
    parsed = pd.to_datetime(clean[col], format=fmt, errors="coerce")
    bad = parsed.isna() & clean[col].notna()
    print(f"\n== {col}: parsed {int(parsed.notna().sum())}, unparseable {int(bad.sum())}, missing {int(clean[col].isna().sum())}")
    if bad.any():
        print(clean.loc[bad, [clean.columns[0], col]].to_string(index=False))

for col in NUMBER_COLUMNS:
    if col not in clean.columns:
        continue
    num = pd.to_numeric(clean[col], errors="coerce")
    bad = num.isna() & clean[col].notna()
    print(f"\n== {col}: numbers {int(num.notna().sum())}, zero {int((num == 0).sum())}, not a number {int(bad.sum())}, missing {int(clean[col].isna().sum())}")
