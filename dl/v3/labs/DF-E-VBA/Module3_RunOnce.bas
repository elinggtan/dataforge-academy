Attribute VB_Name = "Module3_RunOnce"
' DF-E-L003  Run-once protection, backup copy and error handling. Run in Microsoft Excel 16.0 (Windows, English) on 2026-12-29 with the practice files.
Option Explicit

Private Function BatchKey(ws As Worksheet) As String
    Dim lastRow As Long
    lastRow = ws.Cells(ws.Rows.Count, 1).End(xlUp).Row
    BatchKey = "claims_batch|" & (lastRow - 1) & "|" & ws.Cells(2, 1).Value & "|" & ws.Cells(lastRow, 1).Value
End Function

Public Sub ValidateClaimsOnce()
    Dim wb As Workbook, logWs As Worksheet, key As String, hit As Range, nextRow As Long
    Dim oldCalc As XlCalculation

    On Error GoTo Fail                                     ' from here, any run-time error jumps to Fail
    Set wb = PickDataWorkbook(): If wb Is Nothing Then Exit Sub

    If Not SheetExistsPublic(wb, "BatchLog") Then
        Set logWs = wb.Worksheets.Add(After:=wb.Worksheets(wb.Worksheets.Count))
        logWs.Name = "BatchLog"
        logWs.Range("A1:D1").Value = Array("run_at", "batch_key", "status", "rows_checked")
    End If
    Set logWs = wb.Worksheets("BatchLog")
    key = BatchKey(wb.Worksheets("Claims"))
    nextRow = logWs.Cells(logWs.Rows.Count, 1).End(xlUp).Row + 1

    Set hit = logWs.Columns(2).Find(What:=key, LookAt:=xlWhole)
    If Not hit Is Nothing Then
        logWs.Cells(nextRow, 1).Resize(1, 4).Value = Array(Format(Now, "yyyy-mm-dd hh:nn"), key, "SKIPPED_ALREADY_RUN", 0)
        MsgBox "This batch was already checked on " & hit.Offset(0, -1).Value & ". Nothing changed."
        Exit Sub
    End If

    ' backup of the data file next to it, before any change (no hard-coded folder)
    wb.SaveCopyAs wb.Path & Application.PathSeparator & "claims_batch_backup_" & Format(Now, "yyyymmdd_hhnn") & ".xlsx"

    oldCalc = Application.Calculation
    Application.ScreenUpdating = False
    Application.Calculation = xlCalculationManual
    ValidateClaimsIn wb                                     ' Module2: same checks on a copy of the sheet
    logWs.Cells(nextRow, 1).Resize(1, 4).Value = Array(Format(Now, "yyyy-mm-dd hh:nn"), key, "DONE", wb.Worksheets("Claims").Cells(wb.Worksheets("Claims").Rows.Count, 1).End(xlUp).Row - 1)

Cleanup:
    Application.ScreenUpdating = True                      ' always restore settings
    If oldCalc <> 0 Then Application.Calculation = oldCalc
    Exit Sub                                               ' keeps normal runs out of the handler below

Fail:
    MsgBox "Stopped: " & Err.Number & " - " & Err.Description, vbExclamation
    Resume Cleanup
End Sub

Public Function SheetExistsPublic(wb As Workbook, sheetName As String) As Boolean
    Dim sh As Object
    For Each sh In wb.Worksheets
        If StrComp(sh.Name, sheetName, vbTextCompare) = 0 Then SheetExistsPublic = True: Exit Function
    Next sh
End Function
