"""One-click export for DF-D-L001 .. DF-D-L005 (the website runs this for you in the browser; you do not need to write files yet).

    from df_export import export_result
    export_result(["line_id", "subtotal", "discount", "net"], rows)      # rows = list of lists or tuples

It checks that every row has as many values as there are column names, shows the table, and offers it as a download
(the website) or writes result.csv next to this file (desktop Python). Writing files yourself is taught in DF-D-L006."""
import csv, io, os


def export_result(columns, rows, filename="result.csv"):
    rows = [list(r) for r in rows]
    bad = [i for i, r in enumerate(rows, 1) if len(r) != len(columns)]
    if bad:
        raise ValueError(f"row(s) {bad} do not have {len(columns)} values")
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(columns); w.writerows(rows)
    text = buf.getvalue()
    print(text)
    try:                                   # in the website (Pyodide) a helper picks the text up for download / grading
        import js  # type: ignore
    except ImportError:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), filename), "w", encoding="utf-8", newline="") as f:
            f.write(text)
    else:
        js.dfExportResult(text, filename)
    return text
