<%@ Language="VBScript" %>
<% Option Explicit %>
<!--#include virtual="/includes/inc_dates.asp"-->
<!--#include virtual="/includes/conn.asp"-->
<!--#include virtual="/includes/inc_mail.asp"-->
<%
'=================================================================
' send.asp?m=yyyy-mm - emails a month's invoice to the buyer as a PDF
'=================================================================
Dim objConn, objFSO, rs, acctID, m, monthLabel, pdfPath, msg

If Session("AcctID") = "" Then
	Response.Write "Your session has ended. Please sign in again."
	Response.End
End If
acctID = CLng(Session("AcctID"))
m = Left(Request.QueryString("m"), 7)
monthLabel = FormatMonth(DateSerial(CInt(Left(m, 4)), CInt(Mid(m, 6, 2)), 1))

' one PDF per account per month: D:\Invoices\<AcctID>\<yyyy-mm>.pdf
pdfPath = "D:\Invoices\" & acctID & "\" & m & ".pdf"
Set objFSO = Server.CreateObject("Scripting.FileSystemObject")

If Not objFSO.FileExists(pdfPath) Then
	msg = "The PDF for " & monthLabel & " isn't ready yet."
Else
	Set rs = objConn.Execute("SELECT InvoiceEmail FROM tblAccounts WHERE AcctID = " & acctID)
	If SendMailWithAttachment(rs("InvoiceEmail"), "Invoice for " & monthLabel, _
			"Your invoice for " & monthLabel & " is attached.", pdfPath) Then
		msg = "Sent to " & Server.HTMLEncode(rs("InvoiceEmail")) & "."
	Else
		msg = "The email could not be sent. Please try again later."
	End If
	rs.Close
End If
Set objFSO = Nothing
CloseConn()
%>
<html>
<head><title>Email invoice</title></head>
<body>
<h2>Invoice for <%= monthLabel %></h2>
<p><%= msg %></p>
<p><a href="list.asp">Back to invoices</a></p>
</body>
</html>
