// fnNormLines: tidy a till export (line_id, week, outlet_id, item_code, amount_rm)
(raw as table) as table =>
let
    Trimmed = Table.TransformColumns(raw, {
        {"line_id",   each Text.Trim(_), type text},
        {"week",      each Text.Trim(_), type text},
        {"outlet_id", each Text.PadStart(Text.Trim(Text.Replace(_, "#(00A0)", " ")), IdWidth, "0"), type text},
        {"item_code", each Text.Upper(Text.Trim(_)), type text},
        {"amount_rm", each Number.FromText(Text.Remove(Text.Trim(_), {","}), "en-US"), type number}}),
    Cents = Table.AddColumn(Trimmed, "cents", each Number.Round([amount_rm] * 100, 0, RoundingMode.AwayFromZero), Int64.Type)
in
    Cents
