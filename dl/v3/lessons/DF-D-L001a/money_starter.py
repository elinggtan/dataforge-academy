# DF-D-L001a money_starter.py  (practice file; all data is made up)
from decimal import Decimal, ROUND_HALF_UP

CENT = Decimal("0.01")

def money(x):
    """Round to cents, 0.5 goes up (like a calculator / Excel ROUND)."""
    return Decimal(x).quantize(CENT, rounding=ROUND_HALF_UP)

def line_total(qty, price, disc_pct):
    subtotal = money(Decimal(price) * qty)
    discount = ...   # fill in: subtotal x disc_pct / 100, then round with money()
    net = ...        # fill in
    return subtotal, discount, net

# Cafe check (shared sample): Ana buys 1 Latte (RM8) and 1 Matcha (RM10), no discount.
print(money(Decimal("8") + Decimal("10")))      # expected 18.00

# Always pass prices as text: "19.99", not 19.99
# print(line_total(2, "12.95", 15))   # remove the # after you fill in the two lines above; expected (25.90, 3.89, 22.01)
