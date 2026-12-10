<%
'=================================================================
' inc_dates.asp
' date helpers for the classic sites. Functions only: pages end up
' including this more than once through other includes.
'=================================================================

'-----------------------------------------------------------------
' GetBusinessDay(dt)
' the sales day a time counts toward. Pass "" for right now.
'-----------------------------------------------------------------
Function GetBusinessDay(dt)
	If IsDate(dt) Then
		GetBusinessDay = DateValue(dt)
	Else
		GetBusinessDay = DateValue(Now())
	End If
End Function

'-----------------------------------------------------------------
' GetNextBakeDay(dt)
' the bake day after dt's sales day. Pass "" for right now.
'-----------------------------------------------------------------
Function GetNextBakeDay(dt)
	GetNextBakeDay = DateAdd("d", 1, GetBusinessDay(dt))
End Function

'-----------------------------------------------------------------
' FormatShortDate(dt)  ->  03/09/2009, or "" when there's no date
'-----------------------------------------------------------------
Function FormatShortDate(dt)
	If IsDate(dt) Then
		FormatShortDate = Right("0" & Month(dt), 2) & "/" & Right("0" & Day(dt), 2) & "/" & Year(dt)
	Else
		FormatShortDate = ""
	End If
End Function

'-----------------------------------------------------------------
' FormatMonth(dt)  ->  March 2009
'-----------------------------------------------------------------
Function FormatMonth(dt)
	FormatMonth = MonthName(Month(dt)) & " " & Year(dt)
End Function

'-----------------------------------------------------------------
' SqlDate(dt)  ->  #3/9/2009#, a date literal for Access SQL
'-----------------------------------------------------------------
Function SqlDate(dt)
	SqlDate = "#" & Month(dt) & "/" & Day(dt) & "/" & Year(dt) & "#"
End Function
%>
