let
    PrevRaw  = List.Sum(fnNormLines(fnLoadCsv("previous.csv"))[amount_rm]),
    CurRaw   = List.Sum(fnNormLines(fnLoadCsv("current.csv"))[amount_rm]),
    CurClean = List.Sum(Current_Clean[amount_rm]),
    ConfPrev = List.Sum(Table.SelectRows(Confirmed_Norm, each [week] = PrevPeriod)[confirmed_rm]),
    ConfCurr = List.Sum(Table.SelectRows(Confirmed_Norm, each [week] = CurrPeriod)[confirmed_rm]),
    Gaps     = Recon[actual_minus_confirmed],
    Positive = List.Sum(List.Select(Gaps, each _ > 0)) ?? 0,
    Negative = List.Sum(List.Select(Gaps, each _ < 0)) ?? 0,
    Result   = #table({"measure", "value"}, {
        {"previous_raw", PrevRaw}, {"previous_confirmed", ConfPrev}, {"current_raw", CurRaw},
        {"current_cleaned", CurClean}, {"current_confirmed", ConfCurr}, {"raw_change", CurRaw - PrevRaw},
        {"confirmed_change", ConfCurr - ConfPrev}, {"export_minus_confirmed_net", Positive + Negative},
        {"export_minus_confirmed_positive", Positive}, {"export_minus_confirmed_negative", Negative},
        {"export_minus_confirmed_absolute", Positive - Negative},
        {"outlets_to_investigate", List.Count(List.Select(Recon[flag], each _ = "INVESTIGATE"))}})
in
    Result
