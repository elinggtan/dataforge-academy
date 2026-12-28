Attribute VB_Name = "Module2_Validate"
' DF-E-L002  Row-by-row field validation on a COPY of the Claims sheet. Run in Microsoft Excel 16.0 (Windows, English) on 2026-12-29 with the practice files.
' Rules: data/learner/DS-E-VBA/rules.md. Cells hold text (ISO dates such as 2026-10-05, amounts such as 71.48).
Option Explicit

Private Function SheetExists(wb As Workbook, sheetName As String) As Boolean
    Dim sh As Object
    For Each sh In wb.Worksheets
        If StrComp(sh.Name, sheetName, vbTextCompare) = 0 Then SheetExists = True: Exit Function
    Next sh
End Function

Private Function IsoToDate(ByVal s As String) As Date
    ' DateSerial does not depend on the Windows date format setting
    IsoToDate = DateSerial(CInt(Left$(s, 4)), CInt(Mid$(s, 6, 2)), CInt(Mid$(s, 9, 2)))
End Function

Private Function IsPlainNumber(ByVal s As String) As Boolean
    ' digits with an optional leading minus and at most one dot: "71.48", "-25.00"; rejects "", "12,50", "1e3"
    Dim body As String
    s = Trim$(s): If Len(s) = 0 Then Exit Function
    body = IIf(Left$(s, 1) = "-", Mid$(s, 2), s)
    If Len(body) = 0 Then Exit Function
    If body Like "*[!0-9.]*" Then Exit Function
    If Len(body) - Len(Replace(body, ".", "")) > 1 Then Exit Function
    If body = "." Then Exit Function
    IsPlainNumber = True
End Function

Public Sub ValidateClaims()
    Dim wb As Workbook
    Set wb = PickDataWorkbook(): If wb Is Nothing Then Exit Sub
    ValidateClaimsIn wb
End Sub

Public Sub ValidateClaimsIn(wb As Workbook)
    Dim src As Worksheet, ws As Worksheet, ex As Worksheet, lists As Worksheet
    Dim lastRow As Long, r As Long, exRow As Long, workName As String
    Dim allowed As Object, seen As Object, k As String, problems As String, amt As String

    Set src = wb.Worksheets("Claims")
    workName = "Claims_check_" & Format(Date, "yyyymmdd")
    If SheetExists(wb, workName) Then MsgBox "Sheet " & workName & " already exists - nothing changed.": Exit Sub

    src.Copy After:=wb.Worksheets(wb.Worksheets.Count)          ' never edit the original sheet
    Set ws = wb.Worksheets(wb.Worksheets.Count)                  ' the copy is now the last sheet
    ws.Name = workName

    Set allowed = CreateObject("Scripting.Dictionary")
    Set lists = wb.Worksheets("Lists")
    For r = 2 To lists.Cells(lists.Rows.Count, 1).End(xlUp).Row
        allowed(CStr(lists.Cells(r, 1).Value)) = True
    Next r

    Set ex = wb.Worksheets.Add(After:=ws): ex.Name = "Exceptions_" & Format(Date, "yyyymmdd")
    ex.Range("A1:B1").Value = Array("claim_id", "rule"): exRow = 2
    ws.Range("J1:K1").Value = Array("check_status", "problems")
    Set seen = CreateObject("Scripting.Dictionary")

    lastRow = ws.Cells(ws.Rows.Count, 1).End(xlUp).Row
    For r = 2 To lastRow                                         ' rows are sorted by claim_id in the file
        problems = ""
        If Trim$(CStr(ws.Cells(r, 9).Value)) <> "Y" Then problems = problems & "V1_NO_RECEIPT;"
        If CStr(ws.Cells(r, 4).Value) > CStr(ws.Cells(r, 5).Value) Then problems = problems & "V2_EXPENSE_AFTER_SUBMISSION;"
        If Not allowed.Exists(CStr(ws.Cells(r, 6).Value)) Then problems = problems & "V3_CATEGORY_NOT_ALLOWED;"
        amt = CStr(ws.Cells(r, 7).Value)
        If Not IsPlainNumber(amt) Then
            problems = problems & "V4_AMOUNT_NOT_POSITIVE_NUMBER;"
        ElseIf Val(amt) <= 0 Then                                ' Val always reads a dot as the decimal point
            problems = problems & "V4_AMOUNT_NOT_POSITIVE_NUMBER;"
        End If
        If IsoToDate(CStr(ws.Cells(r, 5).Value)) - IsoToDate(CStr(ws.Cells(r, 4).Value)) > 90 Then problems = problems & "V5_SUBMITTED_AFTER_90_DAYS;"
        k = ws.Cells(r, 2).Value & "|" & ws.Cells(r, 4).Value & "|" & ws.Cells(r, 6).Value & "|" & ws.Cells(r, 7).Value
        If seen.Exists(k) Then problems = problems & "V6_POSSIBLE_DUPLICATE;" Else seen(k) = ws.Cells(r, 1).Value

        ws.Cells(r, 10).Value = IIf(problems = "", "OK", "CHECK")
        ws.Cells(r, 11).Value = problems
        Dim p As Variant
        For Each p In Split(problems, ";")
            If Len(p) > 0 Then ex.Cells(exRow, 1).Value = ws.Cells(r, 1).Value: ex.Cells(exRow, 2).Value = p: exRow = exRow + 1
        Next p
    Next r
    MsgBox (exRow - 2) & " exceptions written to " & ex.Name
End Sub
