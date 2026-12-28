let
    Raw = fnLoadCsv("current.csv"),
    Norm = fnNormLines(Raw),
    Clean = fnCleanLines(Norm)
in
    Clean
