<%
'=================================================================
' inc_validation.asp
' checks on values that come from forms, query strings and the session
'=================================================================

'-----------------------------------------------------------------
' IsValidAcctID(acctID)
' account numbers are whole numbers from 1 to 999999
'-----------------------------------------------------------------
Function IsValidAcctID(acctID)
	IsValidAcctID = False
	If IsEmpty(acctID) Or IsNull(acctID) Then Exit Function
	If Not IsNumeric(acctID) Then Exit Function
	If InStr(CStr(acctID), ".") > 0 Then Exit Function
	If CDbl(acctID) < 1 Or CDbl(acctID) > 999999 Then Exit Function
	IsValidAcctID = True
End Function

'-----------------------------------------------------------------
' StripTags(s)
' takes out anything that looks like an HTML tag
'-----------------------------------------------------------------
Function StripTags(s)
	Dim re
	If IsEmpty(s) Or IsNull(s) Then
		StripTags = ""
		Exit Function
	End If
	Set re = New RegExp
	re.Pattern = "<[^>]*>"
	re.Global = True
	re.IgnoreCase = True
	StripTags = Trim(re.Replace(CStr(s), ""))
	Set re = Nothing
End Function
%>
