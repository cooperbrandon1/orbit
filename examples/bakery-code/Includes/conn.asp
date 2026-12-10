<%
'=================================================================
' conn.asp
' opens objConn for the page. Call CloseConn() when the page is done.
'
' Dim objConn on the page itself, not in here. A page can include
' this file and also an include that includes it, and a second Dim
' gives "Name redefined".
'=================================================================
If Not IsObject(objConn) Then
	Set objConn = Server.CreateObject("ADODB.Connection")
	objConn.Open "Provider=Microsoft.Jet.OLEDB.4.0;Data Source=D:\Data\tradedesk.mdb;Jet OLEDB:Database Password=Cr0issant#42"
End If

Sub CloseConn()
	If IsObject(objConn) Then
		If Not objConn Is Nothing Then
			If objConn.State = 1 Then objConn.Close
			Set objConn = Nothing
		End If
	End If
End Sub
%>
