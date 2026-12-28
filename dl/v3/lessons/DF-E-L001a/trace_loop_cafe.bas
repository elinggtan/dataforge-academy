Attribute VB_Name = "TraceLoopCafe"
Option Explicit
' Step through with F8. Watch i, hits and total in the Locals window.
' Practice copy of Cafe-Lab-blank.xlsx only. Run in Microsoft Excel 16.0 (Windows, English) on 2026-12-29 with the practice files.
Sub TraceLoopCafe()
    Dim ws As Worksheet
    Dim i As Long, hits As Long
    Dim total As Currency
    Set ws = ThisWorkbook.Worksheets("Lines")
    For i = 6 To 13
        If ws.Cells(i, 5).Value2 = "Matcha" Then
            hits = hits + 1
            total = total + ws.Cells(i, 6).Value2
        End If
        Debug.Print i, hits, total
    Next i
End Sub
