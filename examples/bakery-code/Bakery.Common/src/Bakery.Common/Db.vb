Imports System.Configuration
Imports System.Data.SqlClient

Friend Module Db

    ''' <summary>
    ''' Opens the BackOffice connection from the config file of the app that loads this library.
    ''' </summary>
    Friend Function OpenConnection() As SqlConnection
        Dim conn As New SqlConnection(ConfigurationManager.ConnectionStrings("BackOffice").ConnectionString)
        conn.Open()
        Return conn
    End Function

End Module
