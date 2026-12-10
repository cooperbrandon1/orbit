using BakeryOrders.Catering.Bookings;
using BakeryOrders.Catering.Quotes;
using BakeryOrders.Finance.Reconcile;
using BakeryOrders.GiftCards;
using BakeryOrders.Inventory.Count;
using BakeryOrders.Inventory.SoldOut;
using BakeryOrders.Jobs;
using BakeryOrders.Labels;
using BakeryOrders.Loyalty.Service;
using BakeryOrders.Orders.Data;
using BakeryOrders.Orders.Preorders;
using BakeryOrders.Pos;
using BakeryOrders.Production.BakeCalendar;
using BakeryOrders.Production.Ingredients;
using BakeryOrders.Production.Waste;
using BakeryOrders.Staff;
using BakeryOrders.Staff.Planning;
using BakeryOrders.Stores;
using BakeryOrders.Support.Customers;
using BakeryOrders.Support.Refunds;
using BakeryOrders.Web.Cancel;
using BakeryOrders.Wholesale.Invoices;
using BakeryOrders.Wholesale.Portal;
using BakeryOrders.Wholesale.Portal.Orders;
using FlourCo;
using LabelWise;
using Ledgerly;
using MailPost;
using PayGate;
using Shiftly;
using TaxCalc;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;
var services = builder.Services;

services.AddControllers();
services.AddHttpContextAccessor();
services.AddSingleton(TimeProvider.System);
services.AddNpgsqlDataSource(config.GetConnectionString("Orders")!);

services.AddPayGate(config.GetSection("PayGate"));
services.AddLedgerly(config.GetSection("Ledgerly"));
services.AddMailPost(config.GetSection("MailPost"));
services.AddFlourCo(config.GetSection("FlourCo"));
services.AddLabelWise(config.GetSection("LabelWise"));
services.AddShiftly(config.GetSection("Shiftly"));
services.AddTaxCalc(config.GetSection("TaxCalc"));

services.AddScoped<OrderRepository>();
services.AddScoped<IPreorders, PreorderService>();
services.AddScoped<IBakeCalendar, BakeCalendarService>();
services.AddScoped<IStoreSettings, StoreSettingsService>();
services.AddScoped<LoyaltyService>();
services.AddScoped<GiftCardService>();
services.AddScoped<CounterCheckout>();
services.AddScoped<CancelOrderFlow>();
services.AddScoped<RefundTool>();
services.AddScoped<CustomerLookup>();
services.AddScoped<QuoteBuilder>();
services.AddScoped<CateringBookings>();
services.AddScoped<IngredientOrdering>();
services.AddScoped<WasteLog>();
services.AddScoped<LabelPrinting>();
services.AddScoped<SoldOutSync>();
services.AddScoped<CloseCount>();
services.AddScoped<WeeklySchedule>();
services.AddScoped<StandingOrders>();
services.AddScoped<PortalPrices>();
services.AddScoped<MonthlyInvoices>();
services.AddScoped<SalesReconciliationJob>();
services.AddScoped<NightlyCleanup>();
services.AddHttpClient<StockLookup>();
services.AddHttpClient<ShiftSizer>();
services.AddHttpClient<StandingOrderClient>();
services.AddHostedService<ReportMailer>();

var app = builder.Build();

// Scheduled tasks run this same build with --job <name>.
if (args is ["--job", var job, ..])
{
    await using var scope = app.Services.CreateAsyncScope();
    var run = scope.ServiceProvider;
    var lastMonth = DateOnly.FromDateTime(DateTime.Today.AddMonths(-1));
    await (job switch
    {
        "nightly-cleanup" => run.GetRequiredService<NightlyCleanup>().RunAsync(CancellationToken.None),
        "reconcile-sales" => run.GetRequiredService<SalesReconciliationJob>().RunAsync(CancellationToken.None),
        "standing-orders" => run.GetRequiredService<StandingOrders>().PlaceNextWeekAsync(CancellationToken.None),
        "wholesale-invoices" => run.GetRequiredService<MonthlyInvoices>()
            .RunAsync(new DateOnly(lastMonth.Year, lastMonth.Month, 1), CancellationToken.None),
        _ => throw new ArgumentException($"Unknown job '{job}'."),
    });
    return;
}

app.MapControllers();
app.MapBakeCalendar();
app.Run();
