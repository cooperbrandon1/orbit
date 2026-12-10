<%@ Language="VBScript" %>
<% Option Explicit %>
<!--#include virtual="/includes/inc_dates.asp"-->
<!--#include virtual="/includes/conn.asp"-->
<!--#include virtual="/includes/inc_validation.asp"-->
<%
'=================================================================
' edit.asp - change the delivery day or the note on a standing
' order, or pause it
'=================================================================
Dim objConn, rs, sql, acctID, msg, i

If Not IsValidAcctID(Session("AcctID")) Then
	Response.Write "Your session has ended. Please sign in again."
	Response.End
End If
acctID = CLng(Session("AcctID"))

If Request.Form("StandingOrderID") <> "" Then
	sql = "UPDATE tblStandingOrders SET DeliveryDay = " & CInt(Request.Form("DeliveryDay")) & _
		", Notes = '" & Replace(StripTags(Request.Form("Notes")), "'", "''") & "'" & _
		", Paused = " & CStr(Request.Form("Paused") = "1") & ", ChangedOn = Now()" & _
		" WHERE StandingOrderID = " & CLng(Request.Form("StandingOrderID")) & " AND AcctID = " & acctID
	objConn.Execute sql
	msg = "Saved."
End If

sql = "SELECT s.StandingOrderID, s.Qty, s.DeliveryDay, s.StartsOn, s.Notes, s.Paused, p.ProductName " & _
	"FROM tblStandingOrders s INNER JOIN tblProducts p ON s.ProductID = p.ProductID " & _
	"WHERE s.AcctID = " & acctID & " ORDER BY p.ProductName"
Set rs = Server.CreateObject("ADODB.Recordset")
rs.Open sql, objConn, 0, 1   ' forward only, read only
%>
<html>
<head><title>Your standing orders</title></head>
<body>
<h2>Your standing orders</h2>
<% If msg <> "" Then Response.Write "<p><b>" & msg & "</b></p>" %>
<% Do While Not rs.EOF %>
<form method="post" action="edit.asp">
<input type="hidden" name="StandingOrderID" value="<%= rs("StandingOrderID") %>">
<p><b><%= Server.HTMLEncode(rs("ProductName")) %></b>, <%= rs("Qty") %> a week since <%= FormatShortDate(rs("StartsOn")) %><br>
Delivery day <select name="DeliveryDay">
<% For i = 1 To 7 %>	<option value="<%= i %>"<% If rs("DeliveryDay") = i Then Response.Write " selected" %>><%= WeekdayName(i) %></option>
<% Next %></select>
Note <input type="text" name="Notes" size="30" value="<%= Server.HTMLEncode(rs("Notes") & "") %>">
<input type="checkbox" name="Paused" value="1"<% If rs("Paused") Then Response.Write " checked" %>> Paused
<input type="submit" value="Save"></p>
</form>
<%	rs.MoveNext
Loop
rs.Close
Set rs = Nothing %>
<p><a href="standing.asp">Set up a new standing order</a></p>
</body>
</html>
<% CloseConn() %>
