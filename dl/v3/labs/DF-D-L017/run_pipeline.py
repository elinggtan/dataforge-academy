#!/usr/bin/env python3
"""Re-runnable (idempotent) loader for the monthly sales exports (DF-D-L017).
Usage: python3 -I run_pipeline.py EXPORTS_DIR STATE_DIR
- Processes only CSV files whose SHA-256 is not yet in STATE_DIR/processed.csv, so running it twice adds nothing.
- Appends rows to STATE_DIR/sales_all.csv, writes a log line per file to STATE_DIR/pipeline.log.
- Skips byte-identical duplicate exports and non-CSV files; maps the renamed amount column; removes thousands separators.
- Writes the combined file to a temporary name first and renames it, so a crash never leaves a half-written output."""
import csv, datetime as dt, hashlib, logging, os, sys
from pathlib import Path

KEEP = ["order_id", "line_no", "order_date", "country", "channel", "product_id", "quantity", "net_amount_usd"]
RENAME = {"Net Amount (USD)": "net_amount_usd"}


def main(exports, state):
    exports, state = Path(exports), Path(state); state.mkdir(parents=True, exist_ok=True)
    logging.basicConfig(filename=state / "pipeline.log", level=logging.INFO, format="%(asctime)s %(levelname)-7s %(message)s", force=True)
    done_path, out_path = state / "processed.csv", state / "sales_all.csv"
    done = {}
    if done_path.exists():
        with open(done_path, newline="", encoding="utf-8") as f:
            done = {r["sha256"]: r["file"] for r in csv.DictReader(f)}
    existing = []
    if out_path.exists():
        with open(out_path, newline="", encoding="utf-8") as f:
            existing = list(csv.DictReader(f))
    new_rows, new_done, files = [], [], 0
    for p in sorted(exports.iterdir()):
        if p.suffix.lower() != ".csv":
            logging.info("skipped non-CSV file %s", p.name); continue
        digest = hashlib.sha256(p.read_bytes()).hexdigest()
        if digest in done or digest in {d for d, _ in new_done}:
            logging.info("skipped %s (already processed or identical copy)", p.name); continue
        with open(p, newline="", encoding="utf-8-sig") as f:
            rows = list(csv.DictReader(f))
        for r in rows:
            for old, new in RENAME.items():
                if old in r:
                    r[new] = r.pop(old)
            r["net_amount_usd"] = r["net_amount_usd"].replace(",", "")
            new_rows.append({k: r[k] for k in KEEP})
        new_done.append((digest, p.name)); files += 1
        logging.info("processed file %s rows=%d", p.name, len(rows))
    tmp = out_path.with_suffix(".tmp")
    with open(tmp, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=KEEP, lineterminator="\n"); w.writeheader(); w.writerows(existing + new_rows)
    os.replace(tmp, out_path)
    with open(done_path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n"); w.writerow(["sha256", "file", "recorded_at"])
        for d, n in list(done.items()):
            w.writerow([d, n, ""])
        for d, n in new_done:
            w.writerow([d, n, dt.date.today().isoformat()])
    print(f"files_processed={files} rows_added={len(new_rows)}")


if __name__ == "__main__":
    main(*sys.argv[1:3])
