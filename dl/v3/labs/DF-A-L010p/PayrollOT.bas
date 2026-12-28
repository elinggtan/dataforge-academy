Attribute VB_Name = "PayrollOT"
Option Explicit

Public Sub TracePayrollOT()
    Dim t As ListObject, p As Worksheet
    Dim emp As String, period As String, wage As String
    Dim i As Long, hits As Long
    Dim total As Currency, amount As Variant
    On Error GoTo Problem
    Set t = ThisWorkbook.Worksheets("Lines").ListObjects("PayLines")
    Set p = ThisWorkbook.Worksheets("Practice")
    emp = Trim$(CStr(p.Range("B8").Value2))
    period = Trim$(CStr(p.Range("C5").Value2))
    wage = Trim$(CStr(p.Range("E5").Value2))
    If emp = "" Or period = "" Or wage = "" Then Err.Raise 5, , "Missing employee, period or wage type."
    For i = 1 To t.ListRows.Count
        If Trim$(CStr(t.ListColumns("EmpID").DataBodyRange.Cells(i, 1).Value2)) = emp And _
           Trim$(CStr(t.ListColumns("Period").DataBodyRange.Cells(i, 1).Value2)) = period And _
           Trim$(CStr(t.ListColumns("WageType").DataBodyRange.Cells(i, 1).Value2)) = wage Then
            amount = t.ListColumns("Amount").DataBodyRange.Cells(i, 1).Value2
            If VarType(amount) <> vbDouble Then Err.Raise 5, , "Check amount at data row " & i
            hits = hits + 1
            total = total + CCur(amount)
            Debug.Print i, hits, amount, total
        End If
    Next i
    MsgBox emp & " / " & period & " / " & wage & vbCrLf & hits & " lines, AUD " & Format$(total, "#,##0.00")
    Exit Sub
Problem:
    MsgBox "Stopped. " & Err.Description, vbExclamation
End Sub
