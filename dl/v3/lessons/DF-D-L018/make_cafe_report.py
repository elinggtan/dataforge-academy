#!/usr/bin/env python3
"""DF-D-L018 cafe demo: build cafe_report.xlsx from cafe_daily_summary.csv and cafe_orders_all.csv (fictional data).
Usage:  python make_cafe_report.py            (run inside this folder)
openpyxl only WRITES the formulas; Excel or LibreOffice calculates them when the file is opened."""
import csv
from openpyxl import Workbook
from openpyxl.styles import Font

wb = Workbook()
ws = wb.active
ws.title = "Summary"
ws.append(["date", "orders", "sales_rm", "avg_order_rm"])                 # row 1 = header
with open("cafe_daily_summary.csv", newline="", encoding="utf-8") as f:
    for i, r in enumerate(csv.DictReader(f), start=2):                     # data starts in row 2
        ws.append([r["date"], int(r["orders"]), float(r["sales_rm"]), f"=C{i}/B{i}"])
n = ws.max_row + 1                                                          # first empty row = total row
ws.append(["TOTAL", f"=SUM(B2:B{n-1})", f"=SUM(C2:C{n-1})", f"=C{n}/B{n}"])

for cell in ws[1]:
    cell.font = Font(bold=True)
for row in ws.iter_rows(min_row=2, min_col=3, max_col=4):
    for cell in row:
        cell.number_format = "#,##0.00"
ws.freeze_panes = "A2"
ws.auto_filter.ref = f"A1:D{n-1}"                                           # header + data, not the total row
ws.column_dimensions["A"].width = 12
ws.column_dimensions["C"].width = 14
ws.column_dimensions["D"].width = 14

with open("cafe_orders_all.csv", newline="", encoding="utf-8") as f:
    orders = list(csv.DictReader(f))
for day in sorted({r["order_date"] for r in orders}):
    sh = wb.create_sheet(day)                                               # sheet name 2026-12-01 (no / allowed)
    sh.append(["order_id", "line_no", "order_date", "drink", "amount_rm"])
    for r in orders:
        if r["order_date"] == day:
            sh.append([r["order_id"], int(r["line_no"]), r["order_date"], r["drink"], float(r["amount_rm"])])
    for c in sh[1]:
        c.font = Font(bold=True)
wb.save("cafe_report.xlsx")
print("saved cafe_report.xlsx; Summary total row =", n, "; sheets:", wb.sheetnames)
