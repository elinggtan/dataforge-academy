Attribute VB_Name = "ExceptionsAndLog_skeleton"
Option Explicit
' DF-E-L003a learner skeleton (挖空练习). Fill the parts marked TODO. Work ONLY in your practice copy (.xlsm).
' Rules: never Kill an output, never set DisplayAlerts = False to overwrite, never write into Lines.
' NOT RUN IN MICROSOFT EXCEL - 未在 Microsoft Excel 实测. Compare with the teacher version only after you submit.

Private Const OUT_PREFIX As String = "P05_clean_"
' Practice switch for the failure drill (s4): "" = normal. Put one stage name here to make the run fail on purpose
' at that point, e.g. "after temp save". Set it back to "" when you are done.
Private Const TEST_FAIL_AT As String = ""

Private Sub TestPoint(ByVal pointName As String)
    If Len(TEST_FAIL_AT) > 0 And StrComp(TEST_FAIL_AT, pointName, vbTextCompare) = 0 Then _
        Err.Raise vbObjectError + 99, , "Simulated failure at '" & pointName & "' (TEST_FAIL_AT)"
End Sub

Private Function ColIndex(t As ListObject, ByVal name As String) As Long
    Dim m As Variant
    m = Application.Match(name, t.HeaderRowRange, 0)
    If IsError(m) Then Err.Raise vbObjectError + 1, , "Missing column " & name
    ColIndex = CLng(m)
End Function

Private Function CellKey(ByVal v As Variant) As String
    ' type tag + trimmed text: number 40 -> "n:40", text "40" -> "t:40", error value -> "e:"
    If IsError(v) Then
        CellKey = "e:"
    ElseIf VarType(v) = vbDouble Then
        CellKey = "n:" & CStr(v)
    Else
        CellKey = "t:" & Trim$(CStr(v))
    End If
End Function

Private Function TextOf(ByVal v As Variant) As String
    If IsError(v) Then TextOf = "#ERROR" Else TextOf = Trim$(CStr(v))
End Function

Private Function RemoveOwnTemp(ByVal filePath As String) As Boolean
    ' deletes ONLY the temp file this run created; returns False if it could not
    RemoveOwnTemp = True
    If Len(filePath) = 0 Then Exit Function
    On Error Resume Next
    If Len(Dir(filePath)) > 0 Then Kill filePath
    RemoveOwnTemp = (Err.Number = 0)                       ' checked on the very next line, then switched off
    On Error GoTo 0
End Function

Private Sub CloseNoSave(wb As Workbook)
    On Error Resume Next
    If Not wb Is Nothing Then wb.Close SaveChanges:=False
    On Error GoTo 0
End Sub

Private Function WriteLog(ByVal status As String, ByVal nRead As Long, ByVal nClean As Long, ByVal nExc As Long, _
                          ByVal nSkip As Long, ByVal outFile As String, ByVal note As String) As Boolean
    ' appends one row to sheet Log and one line to run_log.csv; never overwrites an earlier row
    Dim lg As Worksheet, r As Long, f As Integer, stampText As String
    On Error GoTo LogFail
    stampText = Format(Now, "yyyy-mm-dd hh:nn:ss")
    On Error Resume Next: Set lg = ThisWorkbook.Worksheets("Log"): On Error GoTo LogFail
    If lg Is Nothing Then
        Set lg = ThisWorkbook.Worksheets.Add(After:=ThisWorkbook.Worksheets(ThisWorkbook.Worksheets.Count)): lg.Name = "Log"
        lg.Range("A1:F1").Value = Array("run_time", "rows_read", "rows_clean", "exceptions", "output_file", "status")
    End If
    If Len(lg.Range("G1").Value) = 0 Then lg.Range("G1:H1").Value = Array("dup_skipped", "note")
    r = lg.Cells(lg.Rows.Count, 1).End(xlUp).Row + 1          ' append below the last row
    lg.Cells(r, 1).Resize(1, 8).Value = Array(stampText, nRead, nClean, nExc, outFile, status, nSkip, note)
    If Len(ThisWorkbook.Path) > 0 Then
        f = FreeFile
        Open ThisWorkbook.Path & Application.PathSeparator & "run_log.csv" For Append As #f   ' Append never truncates
        Print #f, stampText & "," & nRead & "," & nClean & "," & nExc & "," & nSkip & ",""" & outFile & """,""" & Replace(status, """", "'") & """"
        Close #f
    End If
    WriteLog = True
    Exit Function
LogFail:
    WriteLog = False
End Function

Private Sub VerifyTempCopy(chk As Workbook, ByVal nC As Long, ByVal nE As Long, ByVal cleanTotal As Double, _
                           ByVal cAmt As Long, ByVal nCols As Long, arr As Variant, ByVal cLine As Long, ByVal firstRow As Long)
    ' re-reads the SAVED temp file (not the memory copy) and raises an error on any mismatch
    Dim ws As Worksheet, ex As Worksheet, lastR As Long, r As Long, s As Double, ids As Object, k As String, src As Long
    Set ws = chk.Worksheets("Clean"): Set ex = chk.Worksheets("Exceptions")
    lastR = ws.Cells(ws.Rows.Count, 1).End(xlUp).Row
    If lastR - 1 <> nC Then Err.Raise vbObjectError + 11, , "Temp copy: Clean has " & (lastR - 1) & " rows, expected " & nC
    Set ids = CreateObject("Scripting.Dictionary")
    For r = 2 To lastR
        k = TextOf(ws.Cells(r, 1).Value2)
        If ids.Exists(k) Then Err.Raise vbObjectError + 12, , "Temp copy: LineID " & k & " twice in Clean"
        ids(k) = True
        s = s + ws.Cells(r, cAmt).Value2
    Next r
    If Abs(s - cleanTotal) > 0.005 Then Err.Raise vbObjectError + 13, , "Temp copy: Clean total " & s & " <> " & cleanTotal
    lastR = ex.Cells(ex.Rows.Count, 1).End(xlUp).Row
    If ex.Cells(ex.Rows.Count, 2).End(xlUp).Row > lastR Then lastR = ex.Cells(ex.Rows.Count, 2).End(xlUp).Row   ' blank LineID rows
    If lastR - 1 <> nE Then Err.Raise vbObjectError + 14, , "Temp copy: Exceptions has " & (lastR - 1) & " rows, expected " & nE
    For r = 2 To lastR
        src = CLng(ex.Cells(r, 2).Value2) - firstRow + 1
        If src < 1 Or src > UBound(arr, 1) Then Err.Raise vbObjectError + 15, , "Temp copy: sheet_row out of range at row " & r
        If TextOf(arr(src, cLine)) <> TextOf(ex.Cells(r, 1).Value2) Then Err.Raise vbObjectError + 16, , "Temp copy: sheet_row " & ex.Cells(r, 2).Value2 & " is not LineID " & ex.Cells(r, 1).Value2
    Next r
End Sub

Public Sub BuildCleanAndExceptions()
    Dim oldScreen As Boolean, oldCancel As XlEnableCancelKey, oldStatus As Variant
    Dim t As ListObject, arr As Variant, master As Object, codes As Object, sigs As Object, seen As Object, d As Object
    Dim nb As Workbook, chk As Workbook, outDir As String, stamp As String, tmpPath As String, outPath As String
    Dim tmpMine As Boolean, i As Long, j As Long, n As Long, nCols As Long, issue As String, lid As String, sig As String
    Dim stage As String, why As String, skipped As String, c As Range
    Dim nRead As Long, nC As Long, nE As Long, nSkip As Long, cleanTotal As Double, firstRow As Long
    Dim cLine As Long, cEmp As Long, cPer As Long, cCode As Long, cAmt As Long
    Dim cleanArr() As Variant, excArr() As Variant

    oldScreen = Application.ScreenUpdating                 ' remember the caller's settings first
    oldCancel = Application.EnableCancelKey
    oldStatus = Application.StatusBar
    On Error GoTo Problem
    Application.EnableCancelKey = xlErrorHandler           ' Esc / Ctrl+Break -> error 18 -> Problem
    Application.ScreenUpdating = False

    stage = "read source"
    If Len(ThisWorkbook.Path) = 0 Then Err.Raise vbObjectError + 2, , "Save this practice workbook first (it needs a folder)"
    Set t = ThisWorkbook.Worksheets("Lines").ListObjects("PayLines")
    If t.DataBodyRange Is Nothing Then Err.Raise vbObjectError + 3, , "Table is empty"
    cLine = ColIndex(t, "LineID"): cEmp = ColIndex(t, "EmpID"): cPer = ColIndex(t, "Period")
    cCode = ColIndex(t, "WageType"): cAmt = ColIndex(t, "Amount")
    nCols = t.ListColumns.Count
    arr = t.DataBodyRange.Value2                           ' copy in memory; the Lines sheet is never written
    nRead = UBound(arr, 1): firstRow = t.DataBodyRange.Row
    Set master = CreateObject("Scripting.Dictionary"): Set codes = CreateObject("Scripting.Dictionary")
    Set sigs = CreateObject("Scripting.Dictionary"): Set seen = CreateObject("Scripting.Dictionary")
    For Each c In ThisWorkbook.Worksheets("Master").ListObjects("EmpMaster").DataBodyRange.Columns(1).Cells
        master(TextOf(c.Value2)) = True
    Next c
    For Each c In ThisWorkbook.Worksheets("Codes").ListObjects("KnownCodes").DataBodyRange.Columns(1).Cells
        codes(TextOf(c.Value2)) = True
    Next c

    stage = "check rows"
    For i = 1 To nRead                                     ' pass 1: every business-field signature per LineID
        lid = TextOf(arr(i, cLine))
        sig = CellKey(arr(i, cEmp)) & "|" & CellKey(arr(i, cPer)) & "|" & CellKey(arr(i, cCode)) & "|" & CellKey(arr(i, cAmt))
        If Not sigs.Exists(lid) Then sigs.Add lid, CreateObject("Scripting.Dictionary")
        Set d = sigs(lid): d(sig) = True
    Next i
    ReDim cleanArr(1 To nRead, 1 To nCols): ReDim excArr(1 To nRead, 1 To 3)
    For i = 1 To nRead                                     ' pass 2: first failing check wins
        lid = TextOf(arr(i, cLine)): issue = ""
        If Len(lid) = 0 Then
            issue = "EMPTY_LINEID"
        ElseIf sigs(lid).Count > 1 Then
            issue = "DUP_CONFLICT"                         ' same LineID, some business field differs: all rows
        ElseIf seen.Exists(lid) Then
            issue = "SKIP"                                 ' identical repeat: keep the first copy only
        ElseIf Not master.Exists(TextOf(arr(i, cEmp))) Then
            issue = "MISSING_EMP"
        ElseIf VarType(arr(i, cAmt)) <> vbDouble Then
            issue = "TEXT_AMOUNT"
        ElseIf Not codes.Exists(TextOf(arr(i, cCode))) Then
            issue = "UNKNOWN_CODE"
        End If
        If Len(lid) > 0 Then seen(lid) = True
        Select Case issue
            Case ""
                nC = nC + 1
                For j = 1 To nCols: cleanArr(nC, j) = arr(i, j): Next j
                cleanTotal = cleanTotal + arr(i, cAmt)
            Case "SKIP"
                nSkip = nSkip + 1: skipped = skipped & lid & "@row" & (firstRow + i - 1) & " "
            Case Else
                nE = nE + 1
                excArr(nE, 1) = lid: excArr(nE, 2) = firstRow + i - 1: excArr(nE, 3) = issue
        End Select
    Next i
    If nC + nE + nSkip <> nRead Then Err.Raise vbObjectError + 4, , "Row count does not add up"
    TestPoint "after checks"

    stage = "build output in memory"
    Set nb = Workbooks.Add(xlWBATWorksheet)
    nb.Worksheets(1).Name = "Clean"
    nb.Worksheets.Add(After:=nb.Worksheets(1)).Name = "Exceptions"
    With nb.Worksheets("Clean")
        .Cells.NumberFormat = "@"                          ' keep IDs as text (1801 stays "1801", 0001 keeps its zeros)
        .Columns(cAmt).NumberFormat = "General"
        .Range("A1").Resize(1, nCols).Value = t.HeaderRowRange.Value
        If nC > 0 Then .Range("A2").Resize(nC, nCols).Value = cleanArr   ' top-left nC rows of the array
    End With
    With nb.Worksheets("Exceptions")
        .Columns(1).NumberFormat = "@": .Columns(3).NumberFormat = "@"
        .Range("A1:C1").Value = Array("line_id", "sheet_row", "issue")
        If nE > 0 Then .Range("A2").Resize(nE, 3).Value = excArr
    End With

    stage = "save temp copy"
    outDir = ThisWorkbook.Path & Application.PathSeparator
    stamp = Format(Now, "yyyymmdd_hhnnss")
    ' TODO 1: build tmpPath = outDir & "~tmp_" & OUT_PREFIX & stamp & ".xlsx"; stop with Err.Raise if that name already exists
    ' TODO 2: set tmpMine = True, then nb.SaveAs the temp path (FileFormat:=xlOpenXMLWorkbook) and close nb
    ' TODO 3: open the temp file ReadOnly:=True, call VerifyTempCopy, close it
    ' TODO 4: outPath = outDir & OUT_PREFIX & stamp & ".xlsx"; while Dir(outPath) finds a file, add _2, _3 ...
    ' TODO 5: Name tmpPath As outPath   (rename only - it never overwrites), then tmpMine = False

    WriteLog "OK", nRead, nC, nE, nSkip, outPath, Trim$(skipped)
    MsgBox "OK: " & nRead & " read, " & nC & " clean, " & nE & " exceptions, " & nSkip & " identical repeat(s) skipped." & vbLf & _
           "New file: " & outPath & vbLf & "Earlier outputs were not changed.", vbInformation

Done:
    On Error GoTo 0                                        ' an error here must not jump back into Problem
    Application.ScreenUpdating = oldScreen                 ' put back exactly what the caller had
    Application.EnableCancelKey = oldCancel
    Application.StatusBar = oldStatus
    Exit Sub

Problem:
    why = IIf(Err.Number = 18, "CANCELLED", "FAILED") & " at " & stage & ": " & Err.Number & " " & Err.Description
    ' TODO 6: close chk and nb WITHOUT saving (use CloseNoSave)
    ' TODO 7: if tmpMine, remove only this run's temp file (RemoveOwnTemp)
    ' TODO 8: WriteLog why ... ; show a MsgBox that says nothing was overwritten or deleted
    Resume Done
End Sub
