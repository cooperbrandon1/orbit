<%@ Language="VBScript" %>
<% Option Explicit %>
<!--#include file="../inc/inc_pricing.asp"-->
<%
'=================================================================
' view.asp?m=yyyy-mm - one month's invoice, a line per delivery
'=================================================================
Dim objConn, rs, sql, acctID, monthStart, monthEnd, lineTotal, total

If Session("AcctID") = "" Then
	Response.Write "Your session has ended. Please sign in again."
	Response.End
End If
acctID = CLng(Session("AcctID"))

monthStart = DateSerial(CInt(Left(Request.QueryString("m"), 4)), CInt(Mid(Request.QueryString("m"), 6, 2)), 1)
monthEnd = DateAdd("m", 1, monthStart)

sql = "SELECT d.DeliveryID, d.DeliveryDate, d.Qty, d.Tier, p.ProductName, pr.Price " & _
	"FROM (tblDeliveries d INNER JOIN tblProducts p ON d.ProductID = p.ProductID) " & _
	"INNER JOIN tblPrices pr ON (d.ProductID = pr.ProductID AND d.Tier = pr.Tier) " & _
	"WHERE d.AcctID = " & acctID & " AND d.DeliveryDate >= " & SqlDate(monthStart) & _
	" AND d.DeliveryDate < " & SqlDate(monthEnd) & " ORDER BY d.DeliveryDate, p.ProductName"
Set rs = objConn.Execute(sql)
total = 0
%>
<html>
<head><title>Invoice <%= FormatMonth(monthStart) %></title></head>
<body>
<h2>Invoice for <%= FormatMonth(monthStart) %></h2>
<p>Account <%= acctID %>. Your price tier this week is <%= fnGetTier(acctID) %>.</p>
<table border="1" cellpadding="4">
<tr><th>Date</th><th>Bread</th><th>Qty</th><th>Tier</th><th>Price</th><th>Total</th><% If Session("IsStaff") Then %><th></th><% End If %></tr>
<% Do While Not rs.EOF
	lineTotal = rs("Qty") * rs("Price")
	total = total + lineTotal %>
<tr>
	<td><%= FormatShortDate(rs("DeliveryDate")) %></td>
	<td><%= Server.HTMLEncode(rs("ProductName")) %></td>
	<td><%= rs("Qty") %></td>
	<td><%= rs("Tier") %></td>
	<td><%= FormatCurrency(rs("Price")) %></td>
	<td><%= FormatCurrency(lineTotal) %></td>
	<% If Session("IsStaff") Then %><td><a href="print.asp?d=<%= rs("DeliveryID") %>">Label</a></td><% End If %>
</tr>
<%	rs.MoveNext
Loop
rs.Close %>
<tr><td colspan="5"><b>Total</b></td><td><b><%= FormatCurrency(total) %></b></td></tr>
</table>
<p><a href="send.asp?m=<%= Server.URLEncode(Request.QueryString("m")) %>">Email me this invoice as a PDF</a> | <a href="list.asp">All invoices</a></p>
</body>
</html>
<% CloseConn() %>
