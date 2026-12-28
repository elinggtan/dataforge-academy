Attribute VB_Name = "Module2_Validate_v3"
' =====================================================================================================================
' DF-E-L002  Row-by-row field validation on a COPY of the Claims sheet - V3 rc2 (DataForge V3, 2026-12-28).
' NOT RUN IN MICROSOFT EXCEL - 未在 Microsoft Excel 实测（也没有在任何电脑上执行过这个模块）。
' Expected results come from two independent Python models in work/logs/rR5/: sim_trace.py follows this code line by
' line on a model workbook; sim_spec.py derives the same results from the rules (sqlite3). Both agree = 模拟通过 only,
' never an Excel test.
'
' Needs Module1_Basics (PickDataWorkbook). It REPLACES labs/DF-E-VBA/Module2_Validate.bas: remove that module first
' (right-click Module2_Validate -> Remove Module2_Validate... -> No), otherwise VBA reports "Ambiguous name detected:
' ValidateClaimsIn". Module3_RunOnce_v3.bas (DF-E-L003, rc2) calls ValidateClaimsIn below and reads its result text.
'
' Same six rules as rules.md, same answers on both batches (Q4: 15 exceptions, CHECK 15 / OK 86;
' Q3: 17 exceptions, CHECK 16 / OK 71). What changed from V2:
'  1. INPUT CHECK FIRST, before anything is created: the seven headers are found BY NAME (no fixed column numbers);
'     at least one data row; no blank claim_id - also on the last row, which End(xlUp) on column A alone would miss;
'     no claim_id twice (EX000040 and ex000040 count as the same); expense_date and submitted_date are real
'     yyyy-mm-dd calendar dates (V2 crashed with error 13 on "05/10/2026" or a blank date, after the copy was made,
'     and compared "2026/10/05" as text without noticing); the Lists sheet has categories.
'     Any problem -> one message that lists the sheet rows (first 10), nothing is created.
'  2. TEMP FIRST: results are written to two temp sheets ~tmp_chk_<stamp> and ~tmp_exc_<stamp>, then read back and
'     checked: Claims itself is unchanged; same rows and claim_id order as Claims; every status is OK (no problems)
'     or CHECK (problems); exception rows = problems listed in the copy; CHECK = different claims in the exceptions.
'     Only after the check are both temp sheets renamed to the real output names.
'  3. NEVER OVERWRITE, NEVER DELETE AN EARLIER RESULT: if Claims_check_<date> OR Exceptions_<date> already exists,
'     BOTH new sheets get the next free number: _2, _3 ... (V2 stopped, or - when only Exceptions_<date> existed -
'     made the copy first and then failed on the name with error 1004, leaving a half-made "Claims (2)").
'  4. ON ANY FAILURE only the sheets made by THIS run are removed (never another sheet), and the error is passed on
'     with the stage name. The standalone macro shows it in a MsgBox; Module3 logs FAILED (never DONE).
'     The last successful result stays exactly as it was. Old ~tmp_ sheets from a crash are left alone and reported.
'  5. V6 no longer depends on the row order: for each key (employee_id | expense_date | category | amount) the
'     smallest claim_id is the original; every other claim_id with that key is flagged. Amounts in the key are
'     compared as numbers (1758.91 = 1758.910).
'  6. Cells that Excel already turned into real numbers / real dates are read as numbers / dates; text keeps the V2
'     rule (digits, optional leading minus, at most one dot, read with Val). V2's CStr followed the regional settings.
' Practice switch TEST_FAIL_AT (lesson s4 failure drill): "" = normal run. Set it back to "" when you are done.
' Run it only on a practice copy of claims_batch.xlsx. No e-mail, no files, no external systems.
' =====================================================================================================================
Option Explicit

' "" | "after copy" | "mid write" | "corrupt temp" | "before verify" | "after verify" | "after first rename"
Private Const TEST_FAIL_AT As String = ""
Private Const MAX_LISTED As Long = 10

Private Sub TestPoint(ByVal pointName As String)
    If Len(TEST_FAIL_AT) > 0 And StrComp(TEST_FAIL_AT, pointName, vbTextCompare) = 0 Then _
        Err.Raise vbObjectError + 99, , "Simulated failure at '" & pointName & "' (TEST_FAIL_AT)"
End Sub

Private Function SheetExists(wb As Workbook, ByVal sheetName As String) As Boolean
    Dim sh As Object
    For Each sh In wb.Sheets
        If StrComp(sh.Name, sheetName, vbTextCompare) = 0 Then SheetExists = True: Exit Function
    Next sh
End Function

Private Function FreeName(wb As Workbook, ByVal base As String) As String
    ' base, base_2, base_3 ... : the first name no sheet uses yet
    Dim n As Long, nm As String
    nm = base: n = 1
    Do While SheetExists(wb, nm)
        n = n + 1: nm = base & "_" & n
    Loop
    FreeName = nm
End Function

Private Function ColOf(ws As Worksheet, ByVal headerName As String) As Long
    ' column number of a header in row 1; stops with a clear message instead of reading a wrong column
    Dim m As Variant
    m = Application.Match(headerName, ws.Rows(1), 0)
    If IsError(m) Then Err.Raise vbObjectError + 1, , "Header not found on sheet " & ws.Name & ": " & headerName
    ColOf = CLng(m)
End Function

Private Function RawText(ByVal v As Variant) As String
    If IsError(v) Then RawText = "#ERROR" Else RawText = CStr(v)
End Function

Private Function TextOf(ByVal v As Variant) As String
    TextOf = Trim$(RawText(v))
End Function

Private Function IsoText(ByVal v As Variant, ByRef iso As String) As Boolean
    ' True for text yyyy-mm-dd that is a real calendar date, or a real Excel date value; iso gets "yyyy-mm-dd"
    Dim s As String, d As Date
    iso = ""
    If IsError(v) Then Exit Function
    If VarType(v) = vbDate Then iso = Format$(v, "yyyy-mm-dd"): IsoText = True: Exit Function
    If VarType(v) <> vbString Then Exit Function
    s = Trim$(v)
    If Not s Like "####-##-##" Then Exit Function
    d = DateSerial(CInt(Left$(s, 4)), CInt(Mid$(s, 6, 2)), CInt(Mid$(s, 9, 2)))   ' DateSerial ignores regional settings
    If Format$(d, "yyyy-mm-dd") <> s Then Exit Function    ' 2026-02-30 rolls over to 2026-03-02 -> not a real date
    iso = s: IsoText = True
End Function

Private Function DateOfIso(ByVal s As String) As Date
    DateOfIso = DateSerial(CInt(Left$(s, 4)), CInt(Mid$(s, 6, 2)), CInt(Mid$(s, 9, 2)))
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

Private Function AmountOf(ByVal v As Variant, ByRef amt As Double) As Boolean
    ' True for a real number cell, or text that passes IsPlainNumber (then Val, which always reads a dot as decimal point)
    amt = 0
    If IsError(v) Then Exit Function
    Select Case VarType(v)
        Case vbDouble, vbCurrency, vbInteger, vbLong, vbSingle, vbDecimal
            amt = CDbl(v): AmountOf = True
        Case vbString
            If IsPlainNumber(CStr(v)) Then amt = Val(Trim$(CStr(v))): AmountOf = True
    End Select
End Function

Private Function IdLess(ByVal a As String, ByVal b As String) As Boolean
    ' "earlier" claim_id: shorter first, then character by character (EX000238 < EX900238)
    If Len(a) <> Len(b) Then IdLess = (Len(a) < Len(b)) Else IdLess = (StrComp(a, b, vbBinaryCompare) < 0)
End Function

Private Sub AddBad(ByRef bad As String, ByRef nBad As Long, ByVal msgText As String)
    nBad = nBad + 1
    If nBad <= MAX_LISTED Then
        bad = bad & vbLf & "  " & msgText
    ElseIf nBad = MAX_LISTED + 1 Then
        bad = bad & vbLf & "  ..."
    End If
End Sub

Private Function RemoveOwnSheets(mine As Collection) As String
    ' deletes ONLY the sheets this run created (temp or half-renamed); never any other sheet
    Dim i As Long, oldAlerts As Boolean, nm As String, notRemoved As String
    oldAlerts = Application.DisplayAlerts
    Application.DisplayAlerts = False                      ' only so Excel does not ask "delete this sheet?" for OUR sheet
    For i = mine.Count To 1 Step -1
        nm = "?"
        On Error Resume Next
        nm = mine(i).Name
        mine(i).Delete
        If Err.Number <> 0 Then notRemoved = notRemoved & " " & nm
        Err.Clear
        On Error GoTo 0                                    ' switched off again right after the one risky line
    Next i
    Application.DisplayAlerts = oldAlerts
    If Len(notRemoved) = 0 Then
        RemoveOwnSheets = "Sheets made by this run were removed. Earlier results were not changed."
    Else
        RemoveOwnSheets = "Could not remove:" & notRemoved & " (made by this run - delete by hand). Earlier results were not changed."
    End If
End Function

Private Sub VerifyTemp(src As Worksheet, ws As Worksheet, ex As Worksheet, arr As Variant, ByVal lastRow As Long, _
                       ByVal nCols As Long, ByVal cId As Long, ByVal nExc As Long, ByVal nCheck As Long)
    ' reads the TEMP sheets back (not the memory arrays) and raises an error on the first mismatch
    Dim r As Long, c As Long, st As String, pr As String, lastEx As Long, nChk As Long, nSeg As Long, id As String
    Dim flagged As Object, inEx As Object
    For r = 1 To lastRow                                   ' 1) Claims is still exactly what was read at the start
        For c = 1 To nCols
            If RawText(src.Cells(r, c).Value) <> RawText(arr(r, c)) Then _
                Err.Raise vbObjectError + 20, , "Claims changed at row " & r & ", column " & c
        Next c
    Next r
    If ws.Cells(ws.Rows.Count, cId).End(xlUp).Row <> lastRow Then _
        Err.Raise vbObjectError + 21, , "Temp copy does not have " & (lastRow - 1) & " data rows"
    Set flagged = CreateObject("Scripting.Dictionary"): flagged.CompareMode = vbTextCompare
    For r = 2 To lastRow                                   ' 2) same claim on the same row; status fits the problems text
        If TextOf(ws.Cells(r, cId).Value) <> TextOf(arr(r, cId)) Then _
            Err.Raise vbObjectError + 22, , "Temp copy row " & r & " is not claim " & TextOf(arr(r, cId))
        st = RawText(ws.Cells(r, nCols + 1).Value): pr = RawText(ws.Cells(r, nCols + 2).Value)
        If Not ((st = "OK" And Len(pr) = 0) Or (st = "CHECK" And Len(pr) > 0)) Then _
            Err.Raise vbObjectError + 23, , "Temp copy row " & r & ": status '" & st & "' does not fit problems '" & pr & "'"
        If st = "CHECK" Then nChk = nChk + 1: flagged(TextOf(ws.Cells(r, cId).Value)) = pr
        nSeg = nSeg + Len(pr) - Len(Replace(pr, ";", ""))  ' one ";" after every rule name
    Next r
    If nChk <> nCheck Then Err.Raise vbObjectError + 24, , "CHECK count " & nChk & " is not " & nCheck
    lastEx = ex.Cells(ex.Rows.Count, 1).End(xlUp).Row
    If lastEx - 1 <> nSeg Or nSeg <> nExc Then _
        Err.Raise vbObjectError + 25, , "Exceptions has " & (lastEx - 1) & " rows, the copy lists " & nSeg & " problems"
    Set inEx = CreateObject("Scripting.Dictionary"): inEx.CompareMode = vbTextCompare
    For r = 2 To lastEx                                    ' 3) every exception row belongs to a CHECK claim with that rule
        id = TextOf(ex.Cells(r, 1).Value)
        If Not flagged.Exists(id) Then Err.Raise vbObjectError + 26, , "Exceptions row " & r & ": " & id & " is not a CHECK claim"
        If InStr(1, ";" & flagged(id), ";" & RawText(ex.Cells(r, 2).Value) & ";", vbBinaryCompare) = 0 Then _
            Err.Raise vbObjectError + 27, , "Exceptions row " & r & ": rule is not in the problems of " & id
        inEx(id) = True
    Next r
    If inEx.Count <> nChk Then Err.Raise vbObjectError + 28, , "Exceptions name " & inEx.Count & " claims, CHECK is " & nChk
End Sub

Public Function ValidateClaimsIn(wb As Workbook) As String
    ' Returns "OK|check sheet|exceptions sheet|rows|exceptions|CHECK|OK|old temp sheets".
    ' On any problem: removes its own sheets, then raises an error that names the stage (the caller decides what to show).
    Dim src As Worksheet, lists As Worksheet, ws As Worksheet, ex As Worksheet, sh As Object, mine As Collection
    Dim stage As String, errNo As Long, errText As String, note As String
    Dim nCols As Long, lastRow As Long, r As Long, c As Long, i As Long, n As Long
    Dim cId As Long, cEmp As Long, cExp As Long, cSub As Long, cCat As Long, cAmt As Long, cRec As Long
    Dim arr As Variant, ids As Object, allowed As Object, firstOf As Object, p As Variant
    Dim bad As String, nBad As Long, k As String, isoE As String, isoS As String, amt As Double
    Dim expIso() As String, subIso() As String, rowKey() As String, probs() As String
    Dim nExc As Long, nCheck As Long, leftovers As Long
    Dim tmpChk As String, tmpExc As String, chkName As String, excName As String, stamp As String, dayText As String

    Set mine = New Collection                              ' sheets created by THIS run (the only ones it may remove)
    On Error GoTo Problem

    stage = "read Claims"
    Set src = wb.Worksheets("Claims")
    nCols = src.Cells(1, src.Columns.Count).End(xlToLeft).Column
    cId = ColOf(src, "claim_id"): cEmp = ColOf(src, "employee_id"): cExp = ColOf(src, "expense_date")
    cSub = ColOf(src, "submitted_date"): cCat = ColOf(src, "category"): cAmt = ColOf(src, "amount_spent")
    cRec = ColOf(src, "receipt_attached")
    lastRow = 1
    For c = 1 To nCols                                     ' last row of ANY column: a blank claim_id on the last row still counts
        If src.Cells(src.Rows.Count, c).End(xlUp).Row > lastRow Then lastRow = src.Cells(src.Rows.Count, c).End(xlUp).Row
    Next c
    If lastRow < 2 Then Err.Raise vbObjectError + 10, , "Claims has no data rows - nothing was created."
    arr = src.Range(src.Cells(1, 1), src.Cells(lastRow, nCols)).Value   ' memory copy; arr(r, c) = sheet row r. Claims is never written.

    stage = "read Lists"
    Set lists = wb.Worksheets("Lists")
    Set allowed = CreateObject("Scripting.Dictionary")      ' binary compare = exact match, as rule V3 says
    For r = 2 To lists.Cells(lists.Rows.Count, 1).End(xlUp).Row
        If Len(RawText(lists.Cells(r, 1).Value)) > 0 Then allowed(RawText(lists.Cells(r, 1).Value)) = True
    Next r
    If allowed.Count = 0 Then Err.Raise vbObjectError + 11, , "Lists has no categories in column A - nothing was created."

    stage = "check input"
    Set ids = CreateObject("Scripting.Dictionary"): ids.CompareMode = vbTextCompare   ' EX000040 = ex000040
    ReDim expIso(2 To lastRow): ReDim subIso(2 To lastRow)
    For r = 2 To lastRow
        k = TextOf(arr(r, cId))
        If Len(k) = 0 Then
            AddBad bad, nBad, "row " & r & ": claim_id is blank"
        ElseIf ids.Exists(k) Then
            AddBad bad, nBad, "row " & r & ": claim_id " & k & " is already on row " & ids(k)
        Else
            ids(k) = r
        End If
        If Not IsoText(arr(r, cExp), isoE) Then AddBad bad, nBad, "row " & r & ": expense_date is not a yyyy-mm-dd date"
        If Not IsoText(arr(r, cSub), isoS) Then AddBad bad, nBad, "row " & r & ": submitted_date is not a yyyy-mm-dd date"
        expIso(r) = isoE: subIso(r) = isoS
    Next r
    If nBad > 0 Then Err.Raise vbObjectError + 12, , "Input check found " & nBad & " problem(s); nothing was created. Fix the data, then run again:" & bad

    stage = "apply rules"                                   ' still in memory only
    ReDim rowKey(2 To lastRow): ReDim probs(2 To lastRow)
    Set firstOf = CreateObject("Scripting.Dictionary")      ' key -> smallest claim_id with that key (row order does not matter)
    For r = 2 To lastRow
        If AmountOf(arr(r, cAmt), amt) Then
            rowKey(r) = TextOf(arr(r, cEmp)) & "|" & expIso(r) & "|" & TextOf(arr(r, cCat)) & "|n:" & Trim$(Str$(Round(amt, 2)))
        Else
            rowKey(r) = TextOf(arr(r, cEmp)) & "|" & expIso(r) & "|" & TextOf(arr(r, cCat)) & "|t:" & TextOf(arr(r, cAmt))
        End If
        k = TextOf(arr(r, cId))
        If Not firstOf.Exists(rowKey(r)) Then
            firstOf(rowKey(r)) = k
        ElseIf IdLess(k, CStr(firstOf(rowKey(r)))) Then
            firstOf(rowKey(r)) = k
        End If
    Next r
    For r = 2 To lastRow
        If TextOf(arr(r, cRec)) <> "Y" Then probs(r) = probs(r) & "V1_NO_RECEIPT;"
        If expIso(r) > subIso(r) Then probs(r) = probs(r) & "V2_EXPENSE_AFTER_SUBMISSION;"     ' ISO text sorts like dates
        If Not allowed.Exists(RawText(arr(r, cCat))) Then probs(r) = probs(r) & "V3_CATEGORY_NOT_ALLOWED;"
        If Not AmountOf(arr(r, cAmt), amt) Then
            probs(r) = probs(r) & "V4_AMOUNT_NOT_POSITIVE_NUMBER;"
        ElseIf amt <= 0 Then
            probs(r) = probs(r) & "V4_AMOUNT_NOT_POSITIVE_NUMBER;"
        End If
        If DateOfIso(subIso(r)) - DateOfIso(expIso(r)) > 90 Then probs(r) = probs(r) & "V5_SUBMITTED_AFTER_90_DAYS;"
        If CStr(firstOf(rowKey(r))) <> TextOf(arr(r, cId)) Then probs(r) = probs(r) & "V6_POSSIBLE_DUPLICATE;"
        If Len(probs(r)) > 0 Then
            nCheck = nCheck + 1
            nExc = nExc + Len(probs(r)) - Len(Replace(probs(r), ";", ""))
        End If
    Next r

    For Each sh In wb.Sheets                                ' old temp sheets from a crash: count them, never touch them
        If sh.Name Like "~tmp_*" Then leftovers = leftovers + 1
    Next sh

    stage = "write temp sheets"
    stamp = Format(Now, "yyyymmdd_hhnnss")                 ' nn = minutes, ss = seconds
    tmpChk = FreeName(wb, "~tmp_chk_" & stamp)
    tmpExc = FreeName(wb, "~tmp_exc_" & stamp)
    src.Copy After:=wb.Sheets(wb.Sheets.Count)             ' never edit the original sheet
    Set ws = wb.Sheets(wb.Sheets.Count)                    ' the copy is now the last sheet
    mine.Add ws                                            ' from here this sheet belongs to this run
    ws.Name = tmpChk
    TestPoint "after copy"
    ws.Cells(1, nCols + 1).Value = "check_status"
    ws.Cells(1, nCols + 2).Value = "problems"
    For r = 2 To lastRow
        ws.Cells(r, nCols + 1).Value = IIf(Len(probs(r)) = 0, "OK", "CHECK")
        ws.Cells(r, nCols + 2).Value = probs(r)
        If r = (2 + lastRow) \ 2 Then TestPoint "mid write"   ' about half the rows written = a half-made result
    Next r
    Set ex = wb.Worksheets.Add(After:=ws)
    mine.Add ex
    ex.Name = tmpExc
    ex.Columns(1).NumberFormat = "@"                       ' claim_id stays text
    ex.Range("A1:B1").Value = Array("claim_id", "rule")
    i = 2
    For r = 2 To lastRow
        For Each p In Split(probs(r), ";")
            If Len(p) > 0 Then ex.Cells(i, 1).Value = TextOf(arr(r, cId)): ex.Cells(i, 2).Value = p: i = i + 1
        Next p
    Next r
    If StrComp(TEST_FAIL_AT, "corrupt temp", vbTextCompare) = 0 Then ws.Cells(2, nCols + 1).Value = "??"   ' the check must catch this
    TestPoint "before verify"

    stage = "check temp sheets"
    VerifyTemp src, ws, ex, arr, lastRow, nCols, cId, nExc, nCheck
    TestPoint "after verify"

    stage = "publish"
    dayText = Format(Date, "yyyymmdd")
    n = 1: chkName = "Claims_check_" & dayText: excName = "Exceptions_" & dayText
    Do While SheetExists(wb, chkName) Or SheetExists(wb, excName)   ' an earlier result keeps its name and content
        n = n + 1
        chkName = "Claims_check_" & dayText & "_" & n
        excName = "Exceptions_" & dayText & "_" & n
    Loop
    ws.Name = chkName
    TestPoint "after first rename"
    ex.Name = excName
    Set mine = New Collection                              ' both renamed: from now on they are this run's result
    ValidateClaimsIn = "OK|" & chkName & "|" & excName & "|" & (lastRow - 1) & "|" & nExc & "|" & nCheck & "|" & _
                       (lastRow - 1 - nCheck) & "|" & leftovers
    Exit Function                                          ' keeps a normal run out of the handler below

Problem:
    errNo = Err.Number: errText = Err.Description          ' keep them: the clean-up below resets Err
    note = RemoveOwnSheets(mine)
    On Error GoTo 0
    Err.Raise vbObjectError + 50, "Module2_Validate_v3", "Stopped at '" & stage & "': " & errText & _
              " (error " & errNo & ")" & vbLf & note
End Function

Public Sub ValidateClaims()
    ' standalone button: choose the data file, run the checks, show the result or the reason it stopped
    Dim wb As Workbook, res As String, part() As String, msg As String
    Set wb = PickDataWorkbook(): If wb Is Nothing Then Exit Sub
    On Error GoTo Failed
    res = ValidateClaimsIn(wb)
    part = Split(res, "|")
    msg = part(4) & " exceptions written to " & part(2) & vbLf & _
          "CHECK " & part(5) & ", OK " & part(6) & " of " & part(3) & " claims (status in " & part(1) & ")."
    If CLng(part(7)) > 0 Then msg = msg & vbLf & part(7) & " old ~tmp_ sheet(s) from an unfinished run were left untouched - check them, then delete by hand."
    msg = msg & vbLf & "Earlier result sheets were not changed. Save the file to keep this result."
    MsgBox msg, vbInformation
    Exit Sub
Failed:
    MsgBox "Stopped - no new result was kept." & vbLf & Err.Description, vbExclamation
End Sub
