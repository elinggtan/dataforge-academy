let
    Raw = fnLoadCsv("previous.csv"),
    Norm = fnNormLines(Raw),
    Clean = fnCleanLines(Norm)
in
    Clean
