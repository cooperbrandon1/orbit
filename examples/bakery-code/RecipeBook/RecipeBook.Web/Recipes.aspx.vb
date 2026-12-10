Public Class Recipes
    Inherits System.Web.UI.Page

    Protected Sub gvRecipes_DataBound(ByVal sender As Object, ByVal e As System.EventArgs) Handles gvRecipes.DataBound
        lblCount.Text = gvRecipes.Rows.Count & " recipes"
    End Sub

End Class
