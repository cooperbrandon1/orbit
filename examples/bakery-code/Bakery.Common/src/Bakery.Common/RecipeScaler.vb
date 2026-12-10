Imports System.Data.SqlClient

''' <summary>
''' Recipes scaled to a number of loaves. A recipe is stored for YieldLoaves loaves.
''' </summary>
Public Class RecipeScaler

    Public Shared Function GetRecipeName(ByVal recipeId As Integer) As String
        Using conn As SqlConnection = Db.OpenConnection()
            Dim cmd As New SqlCommand("SELECT Name FROM tblRecipes WHERE RecipeID = @RecipeID", conn)
            cmd.Parameters.AddWithValue("@RecipeID", recipeId)
            Return CStr(cmd.ExecuteScalar())
        End Using
    End Function

    ''' <summary>
    ''' Loaves ordered of the recipe's bread for one bake day.
    ''' </summary>
    Public Shared Function OrderedLoaves(ByVal recipeId As Integer, ByVal bakeDay As Date) As Integer
        Using conn As SqlConnection = Db.OpenConnection()
            Dim cmd As New SqlCommand("SELECT SUM(o.Qty) FROM tblOrders o INNER JOIN tblRecipes r ON o.ProductID = r.ProductID " & _
                                      "WHERE r.RecipeID = @RecipeID AND o.BakeDay = @BakeDay", conn)
            cmd.Parameters.AddWithValue("@RecipeID", recipeId)
            cmd.Parameters.AddWithValue("@BakeDay", bakeDay.Date)
            Dim total As Object = cmd.ExecuteScalar()
            If total Is Nothing OrElse IsDBNull(total) Then Return 0
            Return CInt(total)
        End Using
    End Function

    ''' <summary>
    ''' Each ingredient of a recipe in grams, for a number of loaves.
    ''' </summary>
    Public Shared Function ScaleTo(ByVal recipeId As Integer, ByVal loaves As Integer) As DataTable
        Dim result As New DataTable()
        result.Columns.Add("Ingredient", GetType(String))
        result.Columns.Add("Grams", GetType(Decimal))

        Using conn As SqlConnection = Db.OpenConnection()
            Dim cmd As New SqlCommand("SELECT i.Name, ri.Grams, r.YieldLoaves FROM tblRecipeIngredients ri " & _
                                      "INNER JOIN tblIngredients i ON ri.IngredientID = i.IngredientID " & _
                                      "INNER JOIN tblRecipes r ON ri.RecipeID = r.RecipeID " & _
                                      "WHERE ri.RecipeID = @RecipeID ORDER BY ri.SortOrder", conn)
            cmd.Parameters.AddWithValue("@RecipeID", recipeId)
            Using rdr As SqlDataReader = cmd.ExecuteReader()
                While rdr.Read()
                    Dim factor As Decimal = CDec(loaves) / CDec(rdr("YieldLoaves"))
                    result.Rows.Add(rdr("Name"), Math.Round(CDec(rdr("Grams")) * factor, 0))
                End While
            End Using
        End Using

        Return result
    End Function

End Class
