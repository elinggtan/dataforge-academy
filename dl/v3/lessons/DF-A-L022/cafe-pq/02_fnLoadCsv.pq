// fnLoadCsv: read one CSV from FolderPath; every column stays TEXT; add file_row (header = row 1)
(fileName as text) as table =>
let
    Source   = Csv.Document(File.Contents(FolderPath & fileName), [Delimiter = ",", Encoding = 65001, QuoteStyle = QuoteStyle.Csv]),
    Promoted = Table.PromoteHeaders(Source, [PromoteAllScalars = true]),
    Indexed  = Table.AddIndexColumn(Promoted, "file_row", 2, 1, Int64.Type)
in
    Indexed
