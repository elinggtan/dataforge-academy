Attribute VB_Name = "Recorded"
Sub Macro1()
'
' Macro1 Macro
'
    Range("F6").Select
    Range(Selection, Selection.End(xlDown)).Select
    Selection.NumberFormat = "#,##0.00"
    Range("B5:F5").Select
    Selection.Font.Bold = True
    With Selection.Interior
        .Pattern = xlSolid
        .Color = 15132390
    End With
    Columns("B:F").Select
    Columns("B:F").EntireColumn.AutoFit
    Range("A1").Select
End Sub
