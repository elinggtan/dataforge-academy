"""report_numbers.py - DF-D-L012 reusable helpers for report numbers (fictional practice data only).

Usage (Windows Command Prompt, in this folder):
    python report_numbers.py cafe_daily_cups.csv
Or import in your own script:  from report_numbers import pct, band3, money, moving_avg
"""
import sys
from decimal import Decimal, ROUND_HALF_UP
import numpy as np
import pandas as pd


def pct(values, q):
    """Percentile with the method written down (linear = Excel PERCENTILE.INC). Missing values are dropped first."""
    arr = pd.Series(values, dtype="float64").dropna().to_numpy()
    return float(np.percentile(arr, q, method="linear"))


def band3(values, low_cut, high_cut, labels=("LOW", "MID", "HIGH")):
    """Three bands: < low_cut, < high_cut, the rest. Written from the smallest band first."""
    a = np.asarray(values, dtype="float64")
    return np.where(a < low_cut, labels[0], np.where(a < high_cut, labels[1], labels[2]))


def money(x, places="0.01"):
    """Round half up like a calculator. Pass text or Decimal; a float is turned into text first."""
    return Decimal(str(x)).quantize(Decimal(places), rounding=ROUND_HALF_UP)


def moving_avg(df, date_col, value_col, n=3):
    """Trailing n-period average after sorting by date; the first n-1 rows stay blank (NaN)."""
    out = df.sort_values(date_col).reset_index(drop=True)
    out[f"{value_col}_moving_avg_{n}"] = out[value_col].rolling(n).mean()
    return out


if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "cafe_daily_cups.csv"
    d = pd.read_csv(path)
    print("P50", round(pct(d["cups"], 50), 2), " P90", round(pct(d["cups"], 90), 2), "(method=linear)")
    labels, counts = np.unique(band3(d["cups"], 15, 25), return_counts=True)
    print(dict(zip(labels.tolist(), counts.tolist())))
    print("money(2.675) =", money("2.675"), " money(1.005) =", money("1.005"))
    print(moving_avg(d, "day", "cups").to_csv(index=False, float_format="%.2f"))
