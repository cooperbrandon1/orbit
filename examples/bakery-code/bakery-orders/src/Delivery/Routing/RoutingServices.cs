using MapGrid;
using Microsoft.Extensions.DependencyInjection;

namespace BakeryOrders.Delivery.Routing;

public static class RoutingServices
{
    public static IServiceCollection AddRoutePlanner(this IServiceCollection services) =>
        services.AddMapGrid().AddSingleton<RoutePlanner>();
}
