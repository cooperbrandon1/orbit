<%
'=================================================================
' inc_mail.asp
' email through the MailPost component installed on the server
'=================================================================

'-----------------------------------------------------------------
' SendMailWithAttachment(toAddr, subject, body, filePath)
' sends one message with filePath attached, or with no attachment
' when filePath is "". True when MailPost took the message.
'-----------------------------------------------------------------
Function SendMailWithAttachment(toAddr, subject, body, filePath)
	Dim objMail
	On Error Resume Next
	Set objMail = Server.CreateObject("MailPost.Sender")
	objMail.FromAddress = "accounts@bakery.example"
	objMail.FromName = "Bakery Accounts"
	objMail.AddRecipient toAddr
	objMail.Subject = subject
	objMail.Body = body
	If filePath <> "" Then objMail.AddAttachment filePath
	objMail.Send
	SendMailWithAttachment = (Err.Number = 0)
	Set objMail = Nothing
	On Error GoTo 0
End Function

'-----------------------------------------------------------------
' SendMail(toAddr, subject, body)
'-----------------------------------------------------------------
Function SendMail(toAddr, subject, body)
	SendMail = SendMailWithAttachment(toAddr, subject, body, "")
End Function
%>
