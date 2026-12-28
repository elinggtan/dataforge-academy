// fnCleanLines: identical rows count once; a line_id with more than one version is quarantined (all versions)
(norm as table) as table =>
let
    Signature   = Table.SelectColumns(norm, {"line_id", "period", "employee_id", "pay_code", "gross_aud", "cents"}),
    Distinct    = Table.Distinct(Signature),
    Versions    = Table.Group(Distinct, {"line_id"}, {{"versions", each Table.RowCount(_), Int64.Type}}),
    ConflictIds = Table.SelectRows(Versions, each [versions] > 1),
    // Left Anti join: keep only line_ids that are NOT in the conflict list
    AntiJoined  = Table.NestedJoin(Distinct, {"line_id"}, ConflictIds, {"line_id"}, "conflict", JoinKind.LeftAnti),
    Clean       = Table.RemoveColumns(AntiJoined, {"conflict"})
in
    Clean
