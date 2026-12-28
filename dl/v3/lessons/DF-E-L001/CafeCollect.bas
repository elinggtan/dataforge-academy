Attribute VB_Name = "CafeCollect"
Option Explicit
' DF-E-L001 practice module (fictional cafe data). Use only in your own practice copy (.xlsm).
' Not run in Microsoft Excel in this course build: the website shows a simulated trace only.

Public Sub CollectThreeCups()
    ' Fixed rows: rows 2 to 4 are written into the code
    Dim ws As Worksheet
    Dim r As Long
    Dim total As Currency
    Set ws = ThisWorkbook.Worksheets("Day1")
    total = 0
    For r = 2 To 4
        total = total + ws.Cells(r, 3).Value2
        Debug.Print r, ws.Cells(r, 3).Value2, total
    Next r
    MsgBox "Drawer: RM" & Format(total, "0.00")
End Sub

Public Sub CollectAllCups()
    ' Finds the last used row in column A, and checks the header before adding
    Const SHEET_NAME As String = "Day2"
    Dim ws As Worksheet
    Dim r As Long, lastRow As Long
    Dim total As Currency
    Set ws = ThisWorkbook.Worksheets(SHEET_NAME)
    If ws.Cells(1, 3).Value2 <> "Amount" Then
        MsgBox "Stopped: C1 on " & SHEET_NAME & " is not the Amount header. Nothing was added."
        Exit Sub
    End If
    lastRow = ws.Cells(ws.Rows.Count, 1).End(xlUp).Row
    For r = 2 To lastRow
        total = total + ws.Cells(r, 3).Value2
        Debug.Print r, ws.Cells(r, 3).Value2, total
    Next r
    MsgBox SHEET_NAME & ": " & (lastRow - 1) & " cups, RM" & Format(total, "0.00")
End Sub
