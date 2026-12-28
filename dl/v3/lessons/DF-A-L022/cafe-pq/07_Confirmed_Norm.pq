let
    Raw     = fnLoadCsv("confirmed.csv"),
    Trimmed = Table.TransformColumns(Raw, {
        {"week",         each Text.Trim(_), type text},
        {"outlet_id",    each Text.PadStart(Text.Trim(_), IdWidth, "0"), type text},
        {"confirmed_rm", each Number.FromText(Text.Remove(Text.Trim(_), {","}), "en-US"), type number}}),
    KeyCount = Table.RowCount(Trimmed) - Table.RowCount(Table.Distinct(Trimmed, {"week", "outlet_id"})),
    Checked  = if KeyCount = 0 then Trimmed
               else error Error.Record("Control table key error", "Confirmed has duplicate week + outlet_id rows", KeyCount)
in
    Checked
