<%@ Language="VBScript" %>
<% Option Explicit %>
<!--#include virtual="/includes/inc_dates.asp"-->
<!--#include virtual="/includes/conn.asp"-->
<%
'=================================================================
' standing.asp - set up a weekly standing order
'=================================================================
Dim objConn, rs, sql, i

If Session("AcctID") = "" Then
	Response.Write "Please sign in."
	Response.End
End If

If Request.Form("ProductID") <> "" Then
	sql = "INSERT INTO tblStandingOrders (AcctID, ProductID, Qty, DeliveryDay, StartsOn, Paused, CreatedOn) VALUES (" & _
		CLng(Session("AcctID")) & ", " & CLng(Request.Form("ProductID")) & ", " & CLng(Request.Form("Qty")) & ", " & _
		CInt(Request.Form("DeliveryDay")) & ", " & SqlDate(GetNextBakeDay("")) & ", False, Now())"
	objConn.Execute sql
	Response.Write "<p><font color=""green"">Thank you. Your standing order has been saved.</font></p>"
End If

Set rs = objConn.Execute("SELECT ProductID, ProductName FROM tblProducts ORDER BY ProductName")
%>
<html>
<head><title>Standing Order</title></head>
<body bgcolor="#FFFFFF">
<font face="Arial" size="2">
<h3>Standing Order</h3>
<form method="post" action="<%= Request.ServerVariables("SCRIPT_NAME") %>">
Bread: <select name="ProductID">
<% Do While Not rs.EOF %>
<option value="<%= rs("ProductID") %>"><%= rs("ProductName") %></option>
<% rs.MoveNext
Loop
rs.Close %>
</select><br>
Quantity: <input type="text" name="Qty" size="4"><br>
Day: <select name="DeliveryDay">
<% For i = 1 To 7 %><option value="<%= i %>"><%= WeekdayName(i) %></option><% Next %>
</select><br>
<input type="submit" value="Submit">
</form>
</font>
</body>
</html>
<% CloseConn() %>
