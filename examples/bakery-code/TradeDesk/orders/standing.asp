<%@ Language="VBScript" %>
<% Option Explicit %>
<!--#include virtual="/includes/inc_dates.asp"-->
<!--#include virtual="/includes/conn.asp"-->
<!--#include file="../inc/inc_pricing.asp"-->
<%
'=================================================================
' standing.asp - set up a weekly standing order
'=================================================================
Dim objConn, rs, sql, acctID, tier, productID, qty, deliveryDay, errMsg, i

If Session("AcctID") = "" Then
	Response.Write "Your session has ended. Please sign in again."
	Response.End
End If
acctID = CLng(Session("AcctID"))
tier = fnGetTier(acctID)

If Request.Form("btnSave") <> "" Then
	productID = CLng(Request.Form("ProductID"))
	qty = CLng("0" & Request.Form("Qty"))
	deliveryDay = CInt(Request.Form("DeliveryDay"))

	If qty < 1 Then errMsg = "Enter how many loaves you want each week."
	If tier = "C" And qty > 50 Then
		errMsg = "Accounts on tier C can have up to 50 loaves on a standing order. Please call us to order more."
	End If

	If errMsg = "" Then
		sql = "INSERT INTO tblStandingOrders (AcctID, ProductID, Qty, DeliveryDay, StartsOn, Paused, CreatedOn) VALUES (" & _
			acctID & ", " & productID & ", " & qty & ", " & deliveryDay & ", " & SqlDate(GetNextBakeDay("")) & ", False, Now())"
		objConn.Execute sql
		Set rs = objConn.Execute("SELECT @@IDENTITY AS NewID")
		i = rs("NewID").Value
		rs.Close
		CloseConn()
		Response.Redirect "confirm.asp?id=" & i
	End If
End If

Set rs = objConn.Execute("SELECT ProductID, ProductName FROM tblProducts WHERE Wholesale = True ORDER BY ProductName")
%>
<html>
<head><title>Standing order</title></head>
<body>
<h2>New standing order</h2>
<p>Your price tier is <b><%= tier %></b>. A new standing order starts <%= FormatShortDate(GetNextBakeDay("")) %>.</p>
<% If errMsg <> "" Then Response.Write "<p style=""color:red"">" & errMsg & "</p>" %>
<form method="post" action="standing.asp">
<table>
<tr><td>Bread</td><td><select name="ProductID">
<% Do While Not rs.EOF %>
	<option value="<%= rs("ProductID") %>"><%= Server.HTMLEncode(rs("ProductName")) %> (<%= FormatCurrency(fnGetPrice(rs("ProductID"), tier)) %>)</option>
<%	rs.MoveNext
Loop
rs.Close %>
</select></td></tr>
<tr><td>Loaves a week</td><td><input type="text" name="Qty" size="4" value="<%= Server.HTMLEncode(Request.Form("Qty")) %>"></td></tr>
<tr><td>Delivery day</td><td><select name="DeliveryDay">
<% For i = 1 To 7 %>	<option value="<%= i %>"><%= WeekdayName(i) %></option>
<% Next %></select></td></tr>
</table>
<input type="submit" name="btnSave" value="Save standing order">
</form>
<p><a href="edit.asp">Change or pause a standing order</a> | <a href="../invoices/list.asp">Invoices</a></p>
</body>
</html>
<% CloseConn() %>
