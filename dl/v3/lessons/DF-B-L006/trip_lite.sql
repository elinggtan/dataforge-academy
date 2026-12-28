-- trip_lite: three friends share a Penang trip (fictional). Run in DB Browser for SQLite: Execute SQL tab.
CREATE TABLE friends (name TEXT PRIMARY KEY, home_city TEXT);
CREATE TABLE expenses (expense_id TEXT PRIMARY KEY, paid_by TEXT, item TEXT, amount_rm REAL);
INSERT INTO friends VALUES ('Ana', 'Petaling Jaya'), ('Mei', 'Kuala Lumpur'), ('Ken', 'Shah Alam');
INSERT INTO expenses VALUES ('E01', 'Ana', 'Hotel', 360), ('E02', 'Mei', 'Grab', 45), ('E03', 'Ken', 'Dinner', 128),
 ('E04', 'Ana', 'Breakfast', 31), ('E05', 'Mei', 'Tickets', 90), ('E06', 'Ken', 'Snacks', 20);
