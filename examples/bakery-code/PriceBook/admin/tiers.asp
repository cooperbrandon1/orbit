<%@ Language="VBScript" %>
<% Option Explicit %>
<!--#include virtual="/includes/conn.asp"-->
<%
'=================================================================
' tiers.asp - the weekly volume each wholesale tier starts at
'=================================================================
Dim objConn, rs, t

If Request.Form("btnSave") <> "" Then
	For Each t In Array("A", "B", "C")
		If IsNumeric(Request.Form("Min_" & t)) Then
			objConn.Execute "UPDATE tblTiers SET MinWeekly = " & CLng(Request.Form("Min_" & t)) & _
				", ChangedBy = '" & Replace(Request.ServerVariables("LOGON_USER"), "'", "''") & "'" & _
				", ChangedOn = Now() WHERE Tier = '" & t & "'"
		End If
	Next
End If

Set rs = objConn.Execute("SELECT Tier, MinWeekly, ChangedBy, ChangedOn FROM tblTiers ORDER BY Tier")
%>
<html>
<head><title>Price tiers</title></head>
<body>
<h2>Price tiers</h2>
<form method="post" action="tiers.asp">
<table border="1" cellpadding="4">
<tr><th>Tier</th><th>Starts at (loaves a week)</th><th>Last changed</th></tr>
<% Do While Not rs.EOF %>
<tr>
	<td><%= rs("Tier") %></td>
	<td><input type="text" name="Min_<%= rs("Tier") %>" value="<%= rs("MinWeekly") %>" size="6"></td>
	<td><%= rs("ChangedOn") %> <%= Server.HTMLEncode(rs("ChangedBy") & "") %></td>
</tr>
<%	rs.MoveNext
Loop
rs.Close %>
</table>
<input type="submit" name="btnSave" value="Save">
</form>
<p><a href="prices.asp">Prices</a></p>
</body>
</html>
<% CloseConn() %>
