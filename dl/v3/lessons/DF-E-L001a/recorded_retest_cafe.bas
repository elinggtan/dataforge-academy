Attribute VB_Name = "RecordedRetestCafe"
Sub Macro3()
'
' Macro3 Macro
'
    Sheets("Lines").Select
    Range("E5").Select
    ActiveCell.FormulaR1C1 = "Item"
    Range("E6:E19").Select
    Selection.HorizontalAlignment = xlCenter
    ActiveWindow.ScrollRow = 1
    Range("B5:F19").Select
    Selection.Borders.LineStyle = xlContinuous
    ActiveCell.Offset(1, 0).Range("A1").Select
End Sub
