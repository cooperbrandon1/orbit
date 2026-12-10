<%@ Language="VBScript" %>
<% Option Explicit %>
<!--#include virtual="/tradedesk/inc/inc_pricing.asp"-->
<%
'=================================================================
' preview.asp?acct=<AcctID> - an account's tier and what it would
' pay for each product, to check before saving new prices
'=================================================================
Dim objConn, rs, acct, tier

acct = Request.QueryString("acct")
If Not IsNumeric(acct) Then Response.Redirect "prices.asp"
tier = fnGetTier(CLng(acct))

Set rs = objConn.Execute("SELECT ProductID, ProductName FROM tblProducts WHERE Wholesale = True ORDER BY ProductName")
%>
<html>
<head><title>Account <%= Server.HTMLEncode(acct) %></title></head>
<body>
<h2>Account <%= Server.HTMLEncode(acct) %>: tier <%= tier %></h2>
<table border="1" cellpadding="4">
<tr><th>Bread</th><th>Price</th></tr>
<% Do While Not rs.EOF %>
<tr>
	<td><%= Server.HTMLEncode(rs("ProductName")) %></td>
	<td><%= FormatCurrency(fnGetPrice(rs("ProductID"), tier)) %></td>
</tr>
<%	rs.MoveNext
Loop
rs.Close %>
</table>
<p><a href="prices.asp">Back to prices</a></p>
</body>
</html>
<% CloseConn() %>
