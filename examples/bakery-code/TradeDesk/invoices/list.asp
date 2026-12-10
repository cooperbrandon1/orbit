<%@ Language="VBScript" %>
<% Option Explicit %>
<!--#include virtual="/includes/inc_dates.asp"-->
<!--#include virtual="/includes/conn.asp"-->
<%
'=================================================================
' list.asp - a buyer's invoices, one a month
'=================================================================
Dim objConn, rs, sql, salesDay, m

If Session("AcctID") = "" Then
	Response.Write "Your session has ended. Please sign in again."
	Response.End
End If
salesDay = GetBusinessDay("")

sql = "SELECT Year(DeliveryDate) AS Y, Month(DeliveryDate) AS M, COUNT(*) AS Deliveries, SUM(Qty) AS Loaves " & _
	"FROM tblDeliveries WHERE AcctID = " & CLng(Session("AcctID")) & _
	" GROUP BY Year(DeliveryDate), Month(DeliveryDate) ORDER BY Year(DeliveryDate) DESC, Month(DeliveryDate) DESC"
Set rs = Server.CreateObject("ADODB.Recordset")
rs.Open sql, objConn, 0, 1   ' forward only, read only
%>
<html>
<head><title>Invoices</title></head>
<body>
<h2>Invoices</h2>
<table border="1" cellpadding="4">
<tr><th>Month</th><th>Deliveries</th><th>Loaves</th><th></th></tr>
<% Do While Not rs.EOF
	m = rs("Y") & "-" & Right("0" & rs("M"), 2) %>
<tr>
	<td><%= FormatMonth(DateSerial(rs("Y"), rs("M"), 1)) %><% If rs("Y") = Year(salesDay) And rs("M") = Month(salesDay) Then Response.Write " (so far)" %></td>
	<td><%= rs("Deliveries") %></td>
	<td><%= rs("Loaves") %></td>
	<td><a href="view.asp?m=<%= m %>">View</a> | <a href="send.asp?m=<%= m %>">Email PDF</a></td>
</tr>
<%	rs.MoveNext
Loop
rs.Close
Set rs = Nothing %>
</table>
<p><a href="../orders/standing.asp">Standing orders</a></p>
</body>
</html>
<% CloseConn() %>
