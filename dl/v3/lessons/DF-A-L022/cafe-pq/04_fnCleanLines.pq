// fnCleanLines: identical rows count once; a line_id with more than one version is quarantined (all versions)
(norm as table) as table =>
let
    Signature   = Table.SelectColumns(norm, {"line_id", "week", "outlet_id", "item_code", "amount_rm", "cents"}),
    Distinct    = Table.Distinct(Signature),
    Versions    = Table.Group(Distinct, {"line_id"}, {{"versions", each Table.RowCount(_), Int64.Type}}),
    ConflictIds = Table.SelectRows(Versions, each [versions] > 1),
    AntiJoined  = Table.NestedJoin(Distinct, {"line_id"}, ConflictIds, {"line_id"}, "conflict", JoinKind.LeftAnti),
    Clean       = Table.RemoveColumns(AntiJoined, {"conflict"})
in
    Clean
