# DF-D-L001 first_steps.py  (practice file; all data is made up)
# Lines that start with # are comments: notes for people. Python skips them.
# Run this file, read the Output, then change one number at a time and run again.

print(2 * 10)                 # 2 cups x RM10 -> the Output shows 20

drink = "Matcha"              # text goes inside quotes
price = 10                    # a whole number (int), no quotes
cups = 2
print(drink, cups * price)    # -> Matcha 20

# Try: change price = 10 to price = 12, press Run again. What do you expect?

before = "  A01_Receipt.CSV "
after = before.strip().lower()
print("[" + before + "]")     # the [ ] make the spaces visible
print("[" + after + "]")
print(len(before), len(after))
