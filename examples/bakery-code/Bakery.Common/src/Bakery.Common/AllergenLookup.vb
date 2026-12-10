Imports System.Data.SqlClient

''' <summary>
''' The allergens in a recipe, worked out from its ingredients.
''' </summary>
Public Class AllergenLookup

    Public Shared Function ForRecipe(ByVal recipeId As Integer) As List(Of String)
        Dim allergens As New List(Of String)

        Using conn As SqlConnection = Db.OpenConnection()
            Dim cmd As New SqlCommand("SELECT DISTINCT a.Name FROM tblRecipeIngredients ri " & _
                                      "INNER JOIN tblIngredientAllergens ia ON ri.IngredientID = ia.IngredientID " & _
                                      "INNER JOIN tblAllergens a ON ia.AllergenID = a.AllergenID " & _
                                      "WHERE ri.RecipeID = @RecipeID ORDER BY a.Name", conn)
            cmd.Parameters.AddWithValue("@RecipeID", recipeId)
            Using rdr As SqlDataReader = cmd.ExecuteReader()
                While rdr.Read()
                    allergens.Add(CStr(rdr("Name")))
                End While
            End Using
        End Using

        Return allergens
    End Function

End Class
