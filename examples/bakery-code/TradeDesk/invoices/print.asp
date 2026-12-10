<%@ Language="VBScript" %>
<% Option Explicit %>
<!--#include virtual="/includes/inc_dates.asp"-->
<!--#include virtual="/includes/conn.asp"-->
<%
'=================================================================
' print.asp?d=<DeliveryID> - prints the label for one delivery on
' the label printer in the office
'=================================================================
Dim objConn, objLabel, rs, sql

If Not Session("IsStaff") Then
	Response.Write "Staff only."
	Response.End
End If

sql = "SELECT d.DeliveryID, d.DeliveryDate, d.Qty, a.AccountName, a.DeliveryAddress, p.ProductName " & _
	"FROM (tblDeliveries d INNER JOIN tblAccounts a ON d.AcctID = a.AcctID) " & _
	"INNER JOIN tblProducts p ON d.ProductID = p.ProductID " & _
	"WHERE d.DeliveryID = " & CLng(Request.QueryString("d"))
Set rs = objConn.Execute(sql)

If Not rs.EOF Then
	Set objLabel = Server.CreateObject("BakeryCOM.LabelPrinter")
	objLabel.AddLine rs("AccountName")
	objLabel.AddLine rs("DeliveryAddress")
	objLabel.AddLine rs("Qty") & " x " & rs("ProductName")
	objLabel.AddLine "Delivery " & rs("DeliveryID") & "   " & FormatShortDate(rs("DeliveryDate"))
	objLabel.Print
	Set objLabel = Nothing
End If
rs.Close
CloseConn()

If Request.ServerVariables("HTTP_REFERER") <> "" Then Response.Redirect Request.ServerVariables("HTTP_REFERER")
Response.Write "Label sent to the printer."
%>
