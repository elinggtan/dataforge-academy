Attribute VB_Name = "RecordedRetest"
Sub Macro2()
'
' Macro2 Macro
'
    Sheets("Lines").Select
    Range("B5").Select
    ActiveCell.FormulaR1C1 = "LineID"
    Range("B5:F5").Select
    Selection.HorizontalAlignment = xlCenter
    ActiveWindow.SmallScroll Down:=12
    Range("F6:F19").Select
    Selection.Style = "Comma"
    Range("B2").Select
End Sub
