<%@ Language="VBScript" %>
<% Option Explicit %>
<!--#include virtual="/includes/inc_dates.asp"-->
<!--#include virtual="/includes/conn.asp"-->
<!--#include virtual="/includes/inc_validation.asp"-->
<%
'=================================================================
' prices.asp - what each product costs in each tier
'=================================================================
Dim objConn, rs, sql, productID, t, acct

If Request.Form("btnPreview") <> "" Then
	acct = Trim(Request.Form("PreviewAcct"))
	If IsValidAcctID(acct) Then Response.Redirect "preview.asp?acct=" & acct
End If

If Request.Form("btnSave") <> "" Then
	productID = CLng(Request.Form("ProductID"))
	For Each t In Array("A", "B", "C")
		If IsNumeric(Request.Form("Price_" & t)) Then
			objConn.Execute "UPDATE tblPrices SET Price = " & CCur(Request.Form("Price_" & t)) & _
				", Note = '" & Replace(StripTags(Request.Form("Note")), "'", "''") & "'" & _
				", ChangedOn = " & SqlDate(GetBusinessDay("")) & _
				" WHERE ProductID = " & productID & " AND Tier = '" & t & "'"
		End If
	Next
End If

sql = "SELECT p.ProductID, p.ProductName, pr.Tier, pr.Price FROM tblProducts p " & _
	"INNER JOIN tblPrices pr ON p.ProductID = pr.ProductID WHERE p.Wholesale = True ORDER BY p.ProductName, pr.Tier"
Set rs = objConn.Execute(sql)
%>
<html>
<head><title>Wholesale prices</title></head>
<body>
<h2>Wholesale prices</h2>
<table border="1" cellpadding="4">
<% Do While Not rs.EOF
	productID = rs("ProductID").Value %>
<form method="post" action="prices.asp"><tr>
	<td><%= Server.HTMLEncode(rs("ProductName")) %><input type="hidden" name="ProductID" value="<%= productID %>"></td>
<%	Do While Not rs.EOF
		If rs("ProductID") <> productID Then Exit Do %>
	<td><%= rs("Tier") %> <input type="text" name="Price_<%= rs("Tier") %>" value="<%= rs("Price") %>" size="6"></td>
<%		rs.MoveNext
	Loop %>
	<td>Note <input type="text" name="Note" size="20"> <input type="submit" name="btnSave" value="Save"></td>
</tr></form>
<% Loop
rs.Close %>
</table>
<form method="post" action="prices.asp">
<p>Preview an account's tier and prices: <input type="text" name="PreviewAcct" size="8">
<input type="submit" name="btnPreview" value="Preview"></p>
</form>
<p><a href="tiers.asp">Price tiers</a></p>
</body>
</html>
<% CloseConn() %>
