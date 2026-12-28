# DF-D-L010-T05 starter: July 2026 class fees per member. It stops with an error.
# Fix the cause (do NOT delete validate=), keep unmatched signups visible, then save the CSV.
import pandas as pd

signups = pd.read_csv("signups.csv", dtype=str)
classes = pd.read_csv("classes.csv", dtype={"class_code": str})
fees = signups.merge(classes, on="class_code", how="inner", validate="many_to_one")
print(fees.groupby("member")["fee_rm"].sum())
