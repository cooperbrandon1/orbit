<%@ Page Language="VB" AutoEventWireup="false" CodeBehind="Scale.aspx.vb" Inherits="RecipeBook.Web.Scale" %>

<!DOCTYPE html>
<html>
<head runat="server">
    <title>Scale a recipe</title>
</head>
<body>
    <form id="form1" runat="server">
        <p><a href="Recipes.aspx">All recipes</a></p>
        <h1><asp:Literal ID="litRecipeName" runat="server" /></h1>
        <p>
            <asp:Button ID="btnScale" runat="server" Text="Scale to orders" />
            <asp:Label ID="lblLoaves" runat="server" />
        </p>
        <asp:GridView ID="gvIngredients" runat="server" AutoGenerateColumns="False" CellPadding="4">
            <Columns>
                <asp:BoundField HeaderText="Ingredient" DataField="Ingredient" />
                <asp:BoundField HeaderText="Grams" DataField="Grams" DataFormatString="{0:N0}" />
            </Columns>
        </asp:GridView>
        <p><strong>Allergens:</strong> <asp:Label ID="lblAllergens" runat="server" /></p>
    </form>
</body>
</html>
