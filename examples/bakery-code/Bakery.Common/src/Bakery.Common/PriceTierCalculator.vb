Imports System.Data.SqlClient

''' <summary>
''' Wholesale price tiers.
''' </summary>
Public Class PriceTierCalculator

    ''' <summary>
    ''' The tier an account buys at: its average weekly volume over the
    ''' last 8 weeks, against the thresholds in tblTiers.
    ''' </summary>
    Public Shared Function GetTierForAccount(ByVal acctId As Integer) As String
        Dim weekly As Double = 0

        Using conn As SqlConnection = Db.OpenConnection()
            ' average weekly volume over the last 8 weeks
            Dim cmd As New SqlCommand("SELECT SUM(Qty) AS Total FROM tblOrders WHERE AcctID = @AcctID AND OrderDate >= @Since", conn)
            cmd.Parameters.AddWithValue("@AcctID", acctId)
            cmd.Parameters.AddWithValue("@Since", DateAdd(DateInterval.WeekOfYear, -8, Today))
            Dim total As Object = cmd.ExecuteScalar()
            If total IsNot Nothing AndAlso Not IsDBNull(total) Then weekly = CDbl(total) / 8

            cmd = New SqlCommand("SELECT TOP 1 Tier FROM tblTiers WHERE MinWeekly <= @Weekly ORDER BY MinWeekly DESC", conn)
            cmd.Parameters.AddWithValue("@Weekly", weekly)
            Dim tier As Object = cmd.ExecuteScalar()
            If tier Is Nothing OrElse IsDBNull(tier) Then Return "C"
            Return CStr(tier)
        End Using
    End Function

End Class
