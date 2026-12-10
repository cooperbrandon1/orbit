using BakeryOrders.Delivery.Routing;

namespace BakeryOrders.Delivery.DriverApp;

public sealed class App(RouteViewModel route) : Application
{
    protected override Window CreateWindow(IActivationState? activationState)
    {
        var stops = new CollectionView
        {
            ItemTemplate = new DataTemplate(() =>
            {
                var label = new Label();
                label.SetBinding(Label.TextProperty, nameof(PlannedStop.Summary));
                return label;
            }),
        };
        stops.SetBinding(ItemsView.ItemsSourceProperty, nameof(RouteViewModel.Stops));
        return new Window(new ContentPage { Title = "Today's route", Content = stops, BindingContext = route });
    }
}
