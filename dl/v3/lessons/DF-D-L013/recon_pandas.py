"""recon_pandas.py - DF-D-L013 config-driven reconciliation (fictional practice data only).

Usage (Windows Command Prompt, in the folder that holds this script):
    python recon_pandas.py cafe_demo
    python recon_pandas.py path\\to\\DS-A-STARTER

Rules, in this order (the order is part of the answer):
 1. ID: strip spaces, pad with zeros to id_width        (" 2 " -> "002")
 2. Exact duplicate lines (all fields equal) count once
 3. Same line_id with different content -> quarantine the whole group (listed, not deleted)
 4. Sum per ID per period FIRST
 5. Then put the approved / confirmed amounts next to it; decide status BEFORE filling blanks with 0

Only recon_config.json changes between folders; this code does not.
Outputs go to out_<folder name>/ next to this script. Each file is written to a temporary
name first and then swapped in, so a run that fails halfway leaves the last good output in place.
"""
import json
import os
import sys

import numpy as np
import pandas as pd


def to_cents(text):
    # "1,250.50" -> 125050 ; whole cents as int64 so totals have no floating-point error
    return (pd.to_numeric(text.str.replace(",", "", regex=False)) * 100).round().astype("int64")


def load(folder, cfg, name, amount_key):
    cols = cfg["columns"]
    df = pd.read_csv(os.path.join(folder, cfg[name]), dtype=str, keep_default_na=False, encoding="utf-8-sig")
    df = df.rename(columns={src: std for std, src in cols.items() if src in df.columns})   # source name -> standard name
    df["employee_id"] = df["employee_id"].str.strip().str.zfill(int(cfg.get("id_width", 4)))
    df["period"] = df["period"].str.strip()
    df["cents"] = to_cents(df[amount_key])
    return df


def clean(df):
    exact = df.drop_duplicates(subset=["line_id", "period", "employee_id", "pay_code", "cents"])  # rule 2
    conflict = exact.groupby("line_id")["line_id"].transform("size") > 1                           # rule 3
    return exact[~conflict], exact[conflict], len(df) - len(exact)


def money(cents):
    return f"{cents // 100}" if cents % 100 == 0 else f"{cents / 100:.2f}"


def write_safely(df, path):
    tmp = path + ".tmp"
    df.to_csv(tmp, index=False, lineterminator="\n")
    os.replace(tmp, path)


def main(folder):
    with open(os.path.join(folder, "recon_config.json"), encoding="utf-8") as f:
        cfg = json.load(f)
    out_cfg = cfg.get("output", {})
    id_col = out_cfg.get("id_column", "employee_id")
    word = out_cfg.get("approved_word", "approved")
    names = {"retained": "retained", "new_hire": "new_hire", "leaver": "leaver", **out_cfg.get("status", {})}

    prev = load(folder, cfg, "previous", "amount")
    curr = load(folder, cfg, "current", "amount")
    ap = load(folder, cfg, "approved", "approved_amount")
    P, C = cfg["prev_period"], cfg["curr_period"]

    pc, pq, pdup = clean(prev)
    cc, cq, cdup = clean(curr)

    totals = pd.DataFrame({"measure": [f"previous_raw", "previous_cleaned", f"previous_{word}", "current_raw", "current_cleaned", f"current_{word}"],
                           "cents": [prev["cents"].sum(), pc["cents"].sum(), ap.loc[ap["period"] == P, "cents"].sum(),
                                     curr["cents"].sum(), cc["cents"].sum(), ap.loc[ap["period"] == C, "cents"].sum()]})

    def by_id(df, period):
        return df[df["period"] == period].groupby("employee_id")["cents"].sum()   # rule 4

    t = pd.DataFrame({"ap_prev": by_id(ap, P), "ap_curr": by_id(ap, C), "cl_prev": by_id(pc, P), "cl_curr": by_id(cc, C)})
    t["status"] = np.select([t["ap_prev"].isna() & t["ap_curr"].notna(), t["ap_prev"].notna() & t["ap_curr"].isna()],
                            [names["new_hire"], names["leaver"]], names["retained"])            # status first ...
    t[["ap_prev", "ap_curr", "cl_prev", "cl_curr"]] = t[["ap_prev", "ap_curr", "cl_prev", "cl_curr"]].fillna(0).astype("int64")  # ... then 0
    t["change"] = t["ap_curr"] - t["ap_prev"]
    t["diff"] = (t["cl_curr"] - t["cl_prev"]) - t["change"]
    t = t.sort_index()

    recon = pd.DataFrame({id_col: t.index,
                          "cleaned_previous": [money(x) for x in t["cl_prev"]],
                          "cleaned_current": [money(x) for x in t["cl_curr"]],
                          f"{word}_change": [money(x) for x in t["change"]],
                          f"actual_minus_{word}": [money(x) for x in t["diff"]],
                          "status": t["status"].values})
    summary = t.groupby("status").agg(n=("status", "size"), c=("change", "sum")).reset_index()
    summary = pd.DataFrame({"status": summary["status"], "employees" if id_col == "employee_id" else "outlets": summary["n"],
                            f"{word}_change": [money(x) for x in summary["c"]]})
    quarantine = pd.concat([pq.assign(file="previous"), cq.assign(file="current")])[["file", "line_id", "period", "employee_id", "pay_code", "cents"]]

    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out_" + os.path.basename(os.path.normpath(folder)))
    os.makedirs(out, exist_ok=True)
    write_safely(pd.DataFrame({"measure": totals["measure"], "value": [money(x) for x in totals["cents"]]}), os.path.join(out, "control_totals.csv"))
    write_safely(recon, os.path.join(out, "reconciliation.csv"))
    write_safely(summary, os.path.join(out, "status_summary.csv"))
    write_safely(quarantine, os.path.join(out, "quarantine.csv"))
    print(f"exact duplicates removed: previous {pdup}, current {cdup}; quarantined lines: {len(pq) + len(cq)}")
    print(pd.DataFrame({"measure": totals["measure"], "value": [money(x) for x in totals["cents"]]}).to_string(index=False))
    print(recon.to_string(index=False))
    print("written to", out)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "cafe_demo")
