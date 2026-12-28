Attribute VB_Name = "RecordedCafe"
Sub FormatCafe()
'
' FormatCafe Macro
'
    Sheets("Lines").Select
    Range("F6").Select
    Range(Selection, Selection.End(xlDown)).Select
    Selection.NumberFormat = "0.00"
    ActiveWindow.SmallScroll Down:=-6
    Range("B5:F5").Select
    With Selection.Font
        .Bold = True
        .Color = 12611584
    End With
    Columns("F:F").Select
    Columns("F:F").EntireColumn.AutoFit
    Range("C2").Select
End Sub
