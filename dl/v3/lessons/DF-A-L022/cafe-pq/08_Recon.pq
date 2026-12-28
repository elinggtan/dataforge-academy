// Outlet reconciliation: union of every outlet key, then four Left Outer joins
let
    CurSum   = Table.Group(Current_Clean,  {"outlet_id"}, {{"cleaned_current",  each List.Sum([amount_rm]), type number}}),
    PrevSum  = Table.Group(Previous_Clean, {"outlet_id"}, {{"cleaned_previous", each List.Sum([amount_rm]), type number}}),
    ConfPrev = Table.RenameColumns(Table.SelectColumns(Table.SelectRows(Confirmed_Norm, each [week] = PrevPeriod),
                   {"outlet_id", "confirmed_rm"}), {{"confirmed_rm", "confirmed_previous"}}),
    ConfCurr = Table.RenameColumns(Table.SelectColumns(Table.SelectRows(Confirmed_Norm, each [week] = CurrPeriod),
                   {"outlet_id", "confirmed_rm"}), {{"confirmed_rm", "confirmed_current"}}),
    Keys = Table.Distinct(Table.Combine({
               Table.SelectColumns(CurSum, {"outlet_id"}), Table.SelectColumns(PrevSum, {"outlet_id"}),
               Table.SelectColumns(ConfPrev, {"outlet_id"}), Table.SelectColumns(ConfCurr, {"outlet_id"}),
               Table.SelectColumns(Outlets_Norm, {"outlet_id"})})),
    J1 = Table.ExpandTableColumn(Table.NestedJoin(Keys, {"outlet_id"}, ConfPrev, {"outlet_id"}, "a", JoinKind.LeftOuter), "a", {"confirmed_previous"}),
    J2 = Table.ExpandTableColumn(Table.NestedJoin(J1, {"outlet_id"}, ConfCurr, {"outlet_id"}, "b", JoinKind.LeftOuter), "b", {"confirmed_current"}),
    J3 = Table.ExpandTableColumn(Table.NestedJoin(J2, {"outlet_id"}, PrevSum, {"outlet_id"}, "c", JoinKind.LeftOuter), "c", {"cleaned_previous"}),
    J4 = Table.ExpandTableColumn(Table.NestedJoin(J3, {"outlet_id"}, CurSum, {"outlet_id"}, "d", JoinKind.LeftOuter), "d", {"cleaned_current"}),
    // decide status BEFORE null becomes 0: null = no record, 0 = a record that is zero
    Status = Table.AddColumn(J4, "status", each
                 if [confirmed_previous] = null and [confirmed_current] <> null then "new_outlet"
                 else if [confirmed_previous] <> null and [confirmed_current] = null then "closed"
                 else if [confirmed_previous] = null and [confirmed_current] = null then "no_confirmation"
                 else "retained", type text),
    Zeroed = Table.ReplaceValue(Status, null, 0, Replacer.ReplaceValue,
                 {"confirmed_previous", "confirmed_current", "cleaned_previous", "cleaned_current"}),
    Diff   = Table.AddColumn(Zeroed, "actual_minus_confirmed", each [cleaned_current] - [confirmed_current], type number),
    Change = Table.AddColumn(Diff, "confirmed_change", each [confirmed_current] - [confirmed_previous], type number),
    Pct    = Table.AddColumn(Change, "confirmed_change_pct", each if [confirmed_previous] = 0 then "N/A"
                 else Number.ToText(Number.Round([confirmed_change] / [confirmed_previous] * 100, 2), "F2", "en-US") & "%", type text),
    Flag   = Table.AddColumn(Pct, "flag", each if [actual_minus_confirmed] <> 0 then "INVESTIGATE" else "", type text),
    Sorted = Table.Sort(Flag, {{"outlet_id", Order.Ascending}})
in
    Sorted
