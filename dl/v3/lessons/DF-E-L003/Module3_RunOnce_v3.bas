Attribute VB_Name = "Module3_RunOnce_v3"
' =====================================================================================================================
' DF-E-L003 Run-once protection, backup copy and error handling - V3 rc2 (DataForge V3, 2026-12-28).
' NOT RUN IN MICROSOFT EXCEL - 未在 Microsoft Excel 实测。Batch keys were recomputed with two Python paths
' (work/logs/wE03/recompute_e_l003.py); everything else follows the Microsoft Learn description of On Error / Resume.
' rc2: run twice / fail midway / rerun / input stop with Module2_Validate_v3 were traced in two independent Python
' models (work/logs/rR5/sim_trace.py, sim_spec.py) = 模拟通过 only, not an Excel test.
' Needs Module1_Basics (PickDataWorkbook, labs/DF-E-VBA/) and Module2_Validate_v3 (ValidateClaimsIn, DF-E-L002 rc2:
' private/answers-v3/DF-E-L002/Module2_v3.bas). With the old Module2_Validate.bas this module does not compile
' ("Expected Function or variable" on res = ValidateClaimsIn(wb)) - on purpose, see point 7.
' Changes from V2 labs/DF-E-VBA/Module3_RunOnce.bas:
'  1. SaveCopyAs silently replaces a file with the same name. The backup name is checked first; if a backup with the
'     same minute already exists, _2, _3 ... is added, so an older backup is never overwritten.
'  2. Saves the caller's ScreenUpdating and Calculation and puts back exactly those values (V2 forced ScreenUpdating True).
'  3. An empty Claims sheet (no data row) stops with a message instead of building a key like claims_batch|0|claim_id|claim_id.
'  4. After writing BatchLog the data workbook is saved, so the log really exists next time (V2 left saving to the user;
'     closing without saving lost the log and the next run would not be recognised as a repeat).
'     The backup was made before any change, so the state before the run can always be opened again.
'  5. A failure is written to BatchLog as FAILED (with the error text) when possible; FAILED never counts as DONE.
'  6. V2 chain problem: if a run failed after Module2 had copied the sheet, the next run found Claims_check_<date>,
'     Module2 quietly exited and Module3 still logged DONE (nothing was checked). rc1 stopped on that sheet; rc2 fixes
'     it at the source (point 7). V3 saves only after success, so the file on disk is always the last good state.
'  7. rc2 (synced with Module2_Validate_v3): ValidateClaimsIn is now a Function. It returns
'     "OK|check sheet|exceptions sheet|rows|exceptions|CHECK|OK|old temp sheets", or raises an error AFTER removing
'     the sheets it made itself (input problems such as a blank or repeated claim_id stop it before anything is made).
'     So DONE is written only for a checked, complete result, and FAILED carries Module2's reason. The rc1 stop on an
'     existing Claims_check_<date> sheet is removed: Module2 v3 never leaves half-made sheets and gives a new result
'     a new name (_2, _3 ...), so a second, different batch on the same day is no longer blocked and an earlier result
'     is never overwritten. BatchLog column E (outputs) names the two sheets of every DONE run = the last good result.
' Run it only on a practice copy of claims_batch.xlsx. No e-mail, no external systems.
' =====================================================================================================================
Option Explicit

Private Function BatchKey(ws As Worksheet) As String
    Dim lastRow As Long
    lastRow = ws.Cells(ws.Rows.Count, 1).End(xlUp).Row
    If lastRow < 2 Then Err.Raise vbObjectError + 1, , "Sheet " & ws.Name & " has no data rows"
    BatchKey = "claims_batch|" & (lastRow - 1) & "|" & ws.Cells(2, 1).Value & "|" & ws.Cells(lastRow, 1).Value
End Function

Private Function FreeBackupName(wb As Workbook) As String
    ' claims_batch_backup_yyyymmdd_hhnn.xlsx; never a name that already exists (SaveCopyAs would replace it silently)
    Dim base As String, p As String, n As Long
    base = wb.Path & Application.PathSeparator & "claims_batch_backup_" & Format(Now, "yyyymmdd_hhnn")   ' nn = minutes
    p = base & ".xlsx": n = 1
    Do While Len(Dir(p)) > 0
        n = n + 1: p = base & "_" & n & ".xlsx"
    Loop
    FreeBackupName = p
End Function

Public Sub ValidateClaimsOnce()
    Dim wb As Workbook, logWs As Worksheet, key As String, hit As Range, nextRow As Long
    Dim oldCalc As XlCalculation, oldScreen As Boolean, saved As Boolean, firstAddr As String, doneAt As String
    Dim res As String, part() As String

    oldScreen = Application.ScreenUpdating
    oldCalc = Application.Calculation
    saved = True                                           ' nothing changed yet
    On Error GoTo Fail                                     ' from here, any run-time error jumps to Fail
    Set wb = PickDataWorkbook(): If wb Is Nothing Then Exit Sub

    If Not SheetExistsPublic(wb, "BatchLog") Then
        Set logWs = wb.Worksheets.Add(After:=wb.Worksheets(wb.Worksheets.Count))
        logWs.Name = "BatchLog"
        logWs.Range("A1:D1").Value = Array("run_at", "batch_key", "status", "rows_checked")
    End If
    Set logWs = wb.Worksheets("BatchLog")
    key = BatchKey(wb.Worksheets("Claims"))                ' from the data itself, never from the clock or user name
    nextRow = logWs.Cells(logWs.Rows.Count, 1).End(xlUp).Row + 1

    ' look for an earlier DONE row with the same key (SKIPPED / FAILED rows with the same key do not count)
    Set hit = logWs.Range("B:B").Find(What:=key, LookIn:=xlValues, LookAt:=xlWhole, MatchCase:=False)
    If Not hit Is Nothing Then
        firstAddr = hit.Address
        Do
            If hit.Offset(0, 1).Value = "DONE" Then doneAt = CStr(hit.Offset(0, -1).Value): Exit Do
            Set hit = logWs.Range("B:B").FindNext(hit)
        Loop While hit.Address <> firstAddr
    End If
    If Len(doneAt) > 0 Then
        logWs.Cells(nextRow, 1).Resize(1, 4).Value = Array(Format(Now, "yyyy-mm-dd hh:nn"), key, "SKIPPED_ALREADY_RUN", 0)
        wb.Save
        MsgBox "This batch was already checked on " & doneAt & ". Nothing changed."
        Exit Sub
    End If

    ' rc2: no stop on an existing Claims_check_<date> any more - Module2_Validate_v3 picks a free name (_2, _3 ...) and
    ' never leaves its own half-made sheets, so an earlier result is kept as it is.

    ' backup of the data file next to it, before any change (no hard-coded folder, never over an older backup)
    wb.SaveCopyAs FreeBackupName(wb)

    saved = False
    Application.ScreenUpdating = False
    Application.Calculation = xlCalculationManual
    res = ValidateClaimsIn(wb)                              ' Module2 v3: checks input, writes temp sheets, checks them, renames
    If Left$(res, 3) <> "OK|" Then Err.Raise vbObjectError + 3, , "Module2 returned no result - nothing logged as DONE"
    part = Split(res, "|")
    If Len(logWs.Range("E1").Value) = 0 Then logWs.Range("E1").Value = "outputs"
    logWs.Cells(nextRow, 1).Resize(1, 5).Value = Array(Format(Now, "yyyy-mm-dd hh:nn"), key, "DONE", CLng(part(3)), _
        part(1) & " + " & part(2))
    wb.Save: saved = True
    MsgBox "Done: " & part(4) & " exceptions in " & part(2) & ", CHECK " & part(5) & " / OK " & part(6) & _
        ". Logged in BatchLog and saved. Earlier results were not changed.", vbInformation

Cleanup:
    On Error GoTo 0
    Application.ScreenUpdating = oldScreen                 ' put back exactly what the caller had
    Application.Calculation = oldCalc
    Exit Sub                                               ' keeps normal runs out of the handler below

Fail:
    MsgBox "Stopped: " & Err.Number & " - " & Err.Description & IIf(saved, "", vbLf & "The workbook was NOT saved; the backup copy is next to it."), vbExclamation
    LogFailure logWs, key, Err.Number & " " & Err.Description
    Resume Cleanup
End Sub

Private Sub LogFailure(logWs As Worksheet, ByVal key As String, ByVal msg As String)
    ' a FAILED row is a note for the reader; it never counts as DONE, so the batch can be run again after the fix
    On Error Resume Next
    If Not logWs Is Nothing Then
        logWs.Cells(logWs.Rows.Count, 1).End(xlUp).Offset(1, 0).Resize(1, 4).Value = Array(Format(Now, "yyyy-mm-dd hh:nn"), key, "FAILED: " & msg, 0)
    End If
    On Error GoTo 0
End Sub

Public Function SheetExistsPublic(wb As Workbook, sheetName As String) As Boolean
    Dim sh As Object
    For Each sh In wb.Worksheets
        If StrComp(sh.Name, sheetName, vbTextCompare) = 0 Then SheetExistsPublic = True: Exit Function
    Next sh
End Function
