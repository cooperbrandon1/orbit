using BakeryOrders.Delivery.Routing;
using TextBell;

namespace BakeryOrders.Delivery.DriverApp;

public static class MauiProgram
{
    public static MauiApp CreateMauiApp()
    {
        var builder = MauiApp.CreateBuilder();
        builder.UseMauiApp<App>();

        builder.Services.AddRoutePlanner();
        builder.Services.AddTextBell();
        // The server address is saved on the phone when the driver signs in.
        builder.Services.AddHttpClient<ServerCheck>(http =>
        {
            if (Preferences.Default.Get("server_address", "") is { Length: > 0 } address) http.BaseAddress = new Uri(address);
        });
        builder.Services.AddSingleton<RouteViewModel>();
        return builder.Build();
    }
}
