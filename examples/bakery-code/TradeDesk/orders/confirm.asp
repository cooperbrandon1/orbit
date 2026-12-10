<%@ Language="VBScript" %>
<% Option Explicit %>
<!--#include virtual="/includes/inc_dates.asp"-->
<!--#include virtual="/includes/conn.asp"-->
<%
'=================================================================
' confirm.asp?id=<StandingOrderID> - a standing order once it's saved
'=================================================================
Dim objConn, rs, sql

If Session("AcctID") = "" Then
	Response.Write "Your session has ended. Please sign in again."
	Response.End
End If

sql = "SELECT s.Qty, s.DeliveryDay, s.StartsOn, p.ProductName FROM tblStandingOrders s " & _
	"INNER JOIN tblProducts p ON s.ProductID = p.ProductID " & _
	"WHERE s.StandingOrderID = " & CLng(Request.QueryString("id")) & " AND s.AcctID = " & CLng(Session("AcctID"))
Set rs = objConn.Execute(sql)
If rs.EOF Then
	rs.Close
	CloseConn()
	Response.Redirect "standing.asp"
End If
%>
<html>
<head><title>Standing order saved</title></head>
<body>
<h2>Standing order saved</h2>
<p><%= rs("Qty") %> x <%= Server.HTMLEncode(rs("ProductName")) %> every <%= WeekdayName(rs("DeliveryDay")) %>,
starting <%= FormatShortDate(rs("StartsOn")) %>.</p>
<div class="terms">
<!--#include virtual="/legal/inc_terms.asp"-->
</div>
<p><a href="edit.asp">Change or pause it</a> | <a href="standing.asp">Set up another</a></p>
</body>
</html>
<%
rs.Close
CloseConn()
%>
