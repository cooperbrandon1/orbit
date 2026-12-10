<!--#include virtual="/includes/inc_dates.asp"-->
<!--#include virtual="/includes/conn.asp"-->
<%
'=================================================================
' inc_pricing.asp
' wholesale price tiers and prices
'=================================================================

'-----------------------------------------------------------------
' fnGetTier(acctID)
' the tier an account buys at: its average weekly volume over the
' last 8 weeks, against the thresholds in tblTiers
'-----------------------------------------------------------------
Function fnGetTier(acctID)
	Dim rs, sql, weekly

	' average weekly volume over the last 8 weeks
	sql = "SELECT SUM(Qty) AS Total FROM tblDeliveries WHERE AcctID = " & CLng(acctID) & _
		" AND DeliveryDate >= " & SqlDate(DateAdd("ww", -8, Date()))
	Set rs = objConn.Execute(sql)
	weekly = 0
	If Not IsNull(rs("Total")) Then weekly = rs("Total") / 8
	rs.Close

	sql = "SELECT TOP 1 Tier FROM tblTiers WHERE MinWeekly <= " & weekly & " ORDER BY MinWeekly DESC"
	Set rs = objConn.Execute(sql)
	If rs.EOF Then
		fnGetTier = "C"
	Else
		fnGetTier = rs("Tier").Value
	End If
	rs.Close
	Set rs = Nothing
End Function

'-----------------------------------------------------------------
' fnGetPrice(productID, tier)
' what one of a product costs in a tier, 0 when it has no price
'-----------------------------------------------------------------
Function fnGetPrice(productID, tier)
	Dim rs
	Set rs = objConn.Execute("SELECT Price FROM tblPrices WHERE ProductID = " & CLng(productID) & _
		" AND Tier = '" & Replace(tier, "'", "''") & "'")
	If rs.EOF Then
		fnGetPrice = 0
	Else
		fnGetPrice = CCur(rs("Price"))
	End If
	rs.Close
	Set rs = Nothing
End Function
%>
