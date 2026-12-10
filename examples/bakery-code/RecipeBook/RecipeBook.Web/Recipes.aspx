<%@ Page Language="VB" AutoEventWireup="false" CodeBehind="Recipes.aspx.vb" Inherits="RecipeBook.Web.Recipes" %>

<!DOCTYPE html>
<html>
<head runat="server">
    <title>Recipes</title>
</head>
<body>
    <form id="form1" runat="server">
        <h1>Recipes</h1>
        <p><asp:Label ID="lblCount" runat="server" /></p>
        <asp:GridView ID="gvRecipes" runat="server" AutoGenerateColumns="False" DataSourceID="sdsRecipes" CellPadding="4">
            <Columns>
                <asp:HyperLinkField HeaderText="Recipe" DataTextField="Name" DataNavigateUrlFields="RecipeID" DataNavigateUrlFormatString="Scale.aspx?id={0}" />
                <asp:BoundField HeaderText="Makes (loaves)" DataField="YieldLoaves" />
            </Columns>
        </asp:GridView>
        <asp:SqlDataSource ID="sdsRecipes" runat="server"
            ConnectionString="<%$ ConnectionStrings:BackOffice %>"
            SelectCommand="SELECT RecipeID, Name, YieldLoaves FROM tblRecipes WHERE Active = 1 ORDER BY Name" />
    </form>
</body>
</html>
