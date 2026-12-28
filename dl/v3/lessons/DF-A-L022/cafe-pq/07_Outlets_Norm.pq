let
    Raw     = fnLoadCsv("outlets.csv"),
    Trimmed = Table.TransformColumns(Raw, {
        {"outlet_id", each Text.PadStart(Text.Trim(_), IdWidth, "0"), type text},
        {"area", each Text.Trim(_), type text}, {"open_from", each Text.Trim(_), type text}, {"open_to", each Text.Trim(_), type text}})
in
    Trimmed
