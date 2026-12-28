// Evidence: one row per distinct line version, how many times it appears, where, and its status
let
    Norm     = fnNormLines(fnLoadCsv("current.csv")),
    Grouped  = Table.Group(Norm, {"line_id", "week", "outlet_id", "item_code", "amount_rm"}, {
                   {"occurrences", each Table.RowCount(_), Int64.Type},
                   {"file_rows",   each Text.Combine(List.Transform([file_row], Text.From), ";"), type text}}),
    Versions = Table.Group(Grouped, {"line_id"}, {{"versions", each Table.RowCount(_), Int64.Type}}),
    Joined   = Table.NestedJoin(Grouped, {"line_id"}, Versions, {"line_id"}, "v", JoinKind.LeftOuter),
    Expanded = Table.ExpandTableColumn(Joined, "v", {"versions"}),
    Status   = Table.AddColumn(Expanded, "status", each
                   if [versions] > 1 then "CONFLICT - quarantined"
                   else if [occurrences] > 1 then "DUPLICATE - counted once" else "KEEP", type text),
    Sorted   = Table.Sort(Status, {{"line_id", Order.Ascending}})
in
    Sorted
