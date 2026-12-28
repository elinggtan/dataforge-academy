Attribute VB_Name = "CafeTrace"
Option Explicit
' Practice copy only. Reads the CafeLines table by column name. Run in Microsoft Excel 16.0 (Windows, English) on 2026-12-29 with the practice files.
Public Sub TraceCafeItem()
    Dim t As ListObject, p As Worksheet
    Dim member As String, dayCode As String, item As String
    Dim i As Long, hits As Long
    Dim total As Currency, amount As Variant
    On Error GoTo Problem
    Set t = ThisWorkbook.Worksheets("Lines").ListObjects("CafeLines")
    Set p = ThisWorkbook.Worksheets("Practice")
    member = Trim$(CStr(p.Range("B8").Value2))
    dayCode = Trim$(CStr(p.Range("C5").Value2))
    item = Trim$(CStr(p.Range("E5").Value2))
    If member = "" Or dayCode = "" Or item = "" Then Err.Raise 5, , "Missing member, day or item."
    For i = 1 To t.ListRows.Count
        If Trim$(CStr(t.ListColumns("MemberID").DataBodyRange.Cells(i, 1).Value2)) = member And _
           Trim$(CStr(t.ListColumns("Day").DataBodyRange.Cells(i, 1).Value2)) = dayCode And _
           Trim$(CStr(t.ListColumns("Item").DataBodyRange.Cells(i, 1).Value2)) = item Then
            amount = t.ListColumns("Amount").DataBodyRange.Cells(i, 1).Value2
            If VarType(amount) <> vbDouble Then Err.Raise 5, , "Check amount at data row " & i
            hits = hits + 1
            total = total + CCur(amount)
            Debug.Print i, hits, amount, total
        End If
    Next i
    MsgBox member & " / " & dayCode & " / " & item & vbCrLf & hits & " lines, RM " & Format$(total, "#,##0.00")
    Exit Sub
Problem:
    MsgBox "Stopped. " & Err.Description, vbExclamation
End Sub
