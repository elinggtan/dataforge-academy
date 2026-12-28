# DF-D-L014 chart_starter.py  (practice copy; fictional cafe data)
# Run in the website Python editor, or on your PC:  py chart_starter.py
# It never deletes an old picture first: it saves to a temporary name,
# checks the file, then replaces. If anything fails, last time's PNG stays.
import os
from pathlib import Path
import matplotlib
matplotlib.use("Agg")               # draw straight to a file (no screen needed)
import matplotlib.pyplot as plt
import pandas as pd

df = pd.read_csv("cafe_week.csv", dtype={"order_id": str})
chart_data = (df.groupby("drink")["amount_rm"].sum()
                .sort_values(ascending=False))          # 1. table first
chart_data.to_csv("chart_data_by_drink.csv", header=["sales_rm"])  # 2. keep the numbers

fig, ax = plt.subplots(figsize=(6, 3))                  # 3. then the picture
ax.barh(chart_data.index[::-1], chart_data.values[::-1])
ax.set_xlim(left=0)
ax.set_title("Matcha brings in the most money this week")
ax.set_xlabel("Sales (RM)")
fig.tight_layout()

out = Path("sales_by_drink.png")
tmp = out.with_suffix(".tmp.png")
fig.savefig(tmp, dpi=120)
plt.close(fig)
if tmp.stat().st_size == 0:
    raise SystemExit("New picture is empty; kept the old " + out.name)
os.replace(tmp, out)                                     # 4. swap in only when OK
print("Saved", out, "from", len(chart_data), "drinks")
