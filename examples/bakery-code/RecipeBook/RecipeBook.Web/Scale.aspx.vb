Imports Bakery.Common

Public Class Scale
    Inherits System.Web.UI.Page

    Private ReadOnly Property RecipeId As Integer
        Get
            Return CInt(Request.QueryString("id"))
        End Get
    End Property

    Protected Sub Page_Load(ByVal sender As Object, ByVal e As System.EventArgs) Handles Me.Load
        If Not IsPostBack Then
            litRecipeName.Text = Server.HtmlEncode(RecipeScaler.GetRecipeName(RecipeId))
            lblAllergens.Text = String.Join(", ", AllergenLookup.ForRecipe(RecipeId).ToArray())
        End If
    End Sub

    Protected Sub btnScale_Click(ByVal sender As Object, ByVal e As System.EventArgs) Handles btnScale.Click
        Dim bakeDay As Date = Date.Today.AddDays(1)
        Dim loaves As Integer = RecipeScaler.OrderedLoaves(RecipeId, bakeDay)

        lblLoaves.Text = String.Format("{0} loaves ordered for {1:dddd d MMMM}", loaves, bakeDay)
        gvIngredients.DataSource = RecipeScaler.ScaleTo(RecipeId, loaves)
        gvIngredients.DataBind()
    End Sub

End Class
