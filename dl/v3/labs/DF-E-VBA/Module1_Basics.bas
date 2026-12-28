Attribute VB_Name = "Module1_Basics"
' DF-E-L001  VBA basics (fictional data). Run in Microsoft Excel 16.0 (Windows, English) on 2026-12-29 with the practice files.
' Put this module in a separate macro workbook (ClaimsTool.xlsm); the data stays in claims_batch.xlsx.
Option Explicit

Public Sub DemoVariables()
    Dim qty As Long, price As Currency, total As Currency, label As String
    qty = 3
    price = 19.99
    total = qty * price                       ' 59.97
    label = "Total: " & Format(total, "0.00") ' "Total: 59.97"
    qty = qty + 2                             ' 5
    total = total + qty * 1.5                 ' 59.97 + 7.5 = 67.47
    Debug.Print qty, price, total, label      ' View > Immediate Window (Ctrl+G)
End Sub

Public Function PickDataWorkbook() As Workbook
    ' Ask the user for the file instead of hard-coding a path such as C:\Users\...
    Dim f As Variant
    f = Application.GetOpenFilename("Excel files (*.xlsx), *.xlsx", , "Choose claims_batch.xlsx")
    If VarType(f) = vbBoolean Then Exit Function          ' user pressed Cancel
    Set PickDataWorkbook = Workbooks.Open(CStr(f))
End Function

Public Sub ShowLastRow()
    Dim wb As Workbook, ws As Worksheet, lastRow As Long, lastCol As Long
    Set wb = PickDataWorkbook(): If wb Is Nothing Then Exit Sub
    Set ws = wb.Worksheets("Claims")
    lastRow = ws.Cells(ws.Rows.Count, 1).End(xlUp).Row        ' last used row in column A
    lastCol = ws.Cells(1, ws.Columns.Count).End(xlToLeft).Column
    MsgBox "Last row: " & lastRow & vbLf & "Data rows: " & (lastRow - 1) & vbLf & "Last column: " & lastCol
End Sub

Public Sub CountClaimsByCountry()
    Dim wb As Workbook, ws As Worksheet, outWs As Worksheet
    Dim lastRow As Long, r As Long, outRow As Long
    Dim counts As Object, k As Variant
    Set wb = PickDataWorkbook(): If wb Is Nothing Then Exit Sub
    Set ws = wb.Worksheets("Claims")
    lastRow = ws.Cells(ws.Rows.Count, 1).End(xlUp).Row
    Set counts = CreateObject("Scripting.Dictionary")          ' Windows only (not available on Mac)
    For r = 2 To lastRow
        k = Trim$(CStr(ws.Cells(r, 3).Value))                    ' column C = country
        counts(k) = counts(k) + 1                                ' a new key starts as Empty; Empty + 1 = 1
    Next r
    Set outWs = wb.Worksheets.Add(After:=wb.Worksheets(wb.Worksheets.Count))
    outWs.Name = "CountryCounts"
    outWs.Range("A1:B1").Value = Array("country", "claims")
    outRow = 2
    For Each k In counts.Keys
        outWs.Cells(outRow, 1).Value = k
        outWs.Cells(outRow, 2).Value = counts(k)
        outRow = outRow + 1
    Next k
    outWs.Range("A1").CurrentRegion.Sort Key1:=outWs.Range("A2"), Order1:=xlAscending, Header:=xlYes
End Sub
