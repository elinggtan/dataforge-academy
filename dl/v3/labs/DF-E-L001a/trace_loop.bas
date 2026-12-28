Attribute VB_Name = "TraceLoop"
Option Explicit
' Step through with F8. Watch i, hits and total in the Locals window.
Sub TraceLoop()
    Dim ws As Worksheet
    Dim i As Long, hits As Long
    Dim total As Currency
    Set ws = ThisWorkbook.Worksheets("Lines")
    For i = 6 To 13
        If ws.Cells(i, 4).Value2 = "P02" Then
            hits = hits + 1
            total = total + ws.Cells(i, 6).Value2
        End If
        Debug.Print i, hits, total
    Next i
End Sub
