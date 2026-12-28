#!/usr/bin/env python3
"""Cafe practice loader for DF-D-L017 (fictional data). Re-runnable: running it twice adds nothing.
Usage:  python cafe_pipeline.py EXPORTS_FOLDER STATE_FOLDER [--fail-midway]
- Reads every .csv in EXPORTS_FOLDER (sorted by name); other files are logged and skipped.
- Remembers each processed file by its SHA-256 (content fingerprint) in STATE_FOLDER/processed.csv.
- Adds new rows to STATE_FOLDER/sales_all.csv: writes sales_all.tmp first, then renames it (os.replace).
- Writes one log line per event to STATE_FOLDER/pipeline.log.
- --fail-midway: practice switch that stops with an error halfway through writing the .tmp file,
  so you can see that sales_all.csv is left exactly as it was."""
import csv, datetime as dt, hashlib, logging, os, sys
from decimal import Decimal
from pathlib import Path

KEEP = ["order_id", "line_no", "drink", "amount_rm"]


def main(exports, state, fail_midway=False):
    exports, state = Path(exports), Path(state)
    state.mkdir(parents=True, exist_ok=True)
    logging.basicConfig(filename=state / "pipeline.log", level=logging.INFO,
                        format="%(asctime)s %(levelname)-7s %(message)s", force=True)
    logging.info("started run")
    done_path, out_path = state / "processed.csv", state / "sales_all.csv"
    done = {}
    if done_path.exists():
        with open(done_path, newline="", encoding="utf-8") as f:
            done = {r["sha256"]: r["file"] for r in csv.DictReader(f)}
    existing = []
    if out_path.exists():
        with open(out_path, newline="", encoding="utf-8") as f:
            existing = list(csv.DictReader(f))
    new_rows, new_done = [], []
    for p in sorted(exports.iterdir()):
        if p.suffix.lower() != ".csv":
            logging.info("skipped non-CSV file %s", p.name)
            continue
        digest = hashlib.sha256(p.read_bytes()).hexdigest()
        if digest in done or digest in {d for d, _ in new_done}:
            logging.info("skipped %s (already processed or identical copy)", p.name)
            continue
        with open(p, newline="", encoding="utf-8-sig") as f:
            rows = list(csv.DictReader(f))
        for r in rows:
            if "," in r["amount_rm"]:
                logging.warning("amount '%s' in %s had a thousands separator", r["amount_rm"], p.name)
                r["amount_rm"] = r["amount_rm"].replace(",", "")
            new_rows.append({k: r[k] for k in KEEP})
        new_done.append((digest, p.name))
        logging.info("processed file %s rows=%d", p.name, len(rows))
    tmp = out_path.with_suffix(".tmp")
    all_rows = existing + new_rows
    with open(tmp, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=KEEP, lineterminator="\n")
        w.writeheader()
        for i, r in enumerate(all_rows):
            if fail_midway and i == len(all_rows) // 2:
                logging.error("stopped halfway while writing %s (practice switch --fail-midway)", tmp.name)
                raise RuntimeError("practice failure: sales_all.csv was not touched")
            w.writerow(r)
    os.replace(tmp, out_path)                      # the old file is replaced only now, in one step
    with open(done_path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["sha256", "file", "recorded_at"])
        for d, n in done.items():
            w.writerow([d, n, ""])
        for d, n in new_done:
            w.writerow([d, n, dt.date.today().isoformat()])
    total = sum(Decimal(r["amount_rm"]) for r in all_rows)
    logging.info("finished run files_processed=%d rows_added=%d", len(new_done), len(new_rows))
    print(f"files_processed={len(new_done)} rows_added={len(new_rows)} total_rm={total:.2f}")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    main(args[0], args[1], fail_midway="--fail-midway" in sys.argv)
