# DF-D-L015 combine_cafe.py  (practice copy; fictional cafe exports)
# Run inside the cafe_exports folder:  py combine_cafe.py
# Safe by design: never edits exports/, never deletes an old output.
# New results go to a temporary file first; only after the checks pass
# is it renamed. If a check fails, last month's output stays as it was.
import csv, hashlib, os
from pathlib import Path
import pandas as pd

RENAME = {"Amount (RM)": "amount_rm"}
KEEP = ["order_id", "order_date", "drink", "amount_rm"]

inventory, seen, parts = [], {}, []
for p in sorted(Path("exports").iterdir()):           # 1. list every file
    if p.suffix.lower() != ".csv":
        inventory.append((p.name, "NO", "not_csv")); continue
    digest = hashlib.sha256(p.read_bytes()).hexdigest()  # 2. fingerprint the bytes
    if digest in seen:
        inventory.append((p.name, "NO", "duplicate_of " + seen[digest])); continue
    seen[digest] = p.name
    inventory.append((p.name, "YES", "ok"))
    df = pd.read_csv(p, dtype=str, keep_default_na=False, encoding="utf-8-sig")
    df = df.rename(columns=RENAME)[KEEP]                 # 3. same names, same columns
    df["amount_rm"] = pd.to_numeric(df["amount_rm"].str.replace(",", "", regex=False))
    df["source_file"] = p.name
    parts.append(df)

sales = pd.concat(parts, ignore_index=True)
sales["year_month"] = sales["order_date"].str[:7]
check = sales.groupby("year_month").agg(files=("source_file", "nunique"),
                                        rows=("order_id", "size"),
                                        amount_rm=("amount_rm", "sum"))
print(check)
if not (check["files"] == 1).all():                     # 4. stop before writing
    raise SystemExit("STOP: a month has more than one different file. Nothing was written.")

latest = check.index.max()
Path("output").mkdir(exist_ok=True)
out = Path("output") / f"combined_{latest}.csv"
tmp = out.with_suffix(".tmp")
sales.drop(columns="year_month").to_csv(tmp, index=False)
if len(pd.read_csv(tmp)) != check["rows"].sum():        # 5. re-read and compare
    raise SystemExit("STOP: row count changed while writing; kept old outputs.")
os.replace(tmp, out)                                    # 6. swap in only when OK
inv = Path("output") / f"file_inventory_{latest}.csv"
with open(inv.with_suffix(".tmp"), "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(["file", "used", "reason"]); w.writerows(inventory)
os.replace(inv.with_suffix(".tmp"), inv)
print("Wrote", out, "and", inv)
