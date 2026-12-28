menu = {"Latte": 8, "Matcha": 10}
order = ["Latte", "matcha"]  # Ana ordered one Latte and one Matcha
total = 0
for drink in order:
    total = total + menu[drink]
print(total)
