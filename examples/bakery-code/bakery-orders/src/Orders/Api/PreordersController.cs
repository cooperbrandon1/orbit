using BakeryOrders.Orders.Preorders;
using Microsoft.AspNetCore.Mvc;

namespace BakeryOrders.Orders.Api;

[ApiController]
[Route("preorders")]
public sealed class PreordersController(IPreorders preorders) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Place(PreorderRequest request, CancellationToken ct)
    {
        var result = await preorders.PlaceAsync(request, ct);
        return result.Order is { } order
            ? CreatedAtAction(nameof(Get), new { orderId = order.Id }, PreorderView.From(order))
            : UnprocessableEntity(new { problem = result.Problem });
    }

    [HttpGet("{orderId}")]
    public async Task<IActionResult> Get(Guid orderId, CancellationToken ct) =>
        await preorders.GetAsync(orderId, ct) is { } order ? Ok(PreorderView.From(order)) : NotFound();

    [HttpGet("{orderId}/status")]
    public async Task<IActionResult> Status(Guid orderId, CancellationToken ct) =>
        await preorders.GetAsync(orderId, ct) is { } order
            ? Ok(new { orderId = order.Id, status = order.Status.ToString(), bakeDay = order.BakeDay })
            : NotFound();

    [HttpPost("{orderId}/cancel")]
    public async Task<IActionResult> Cancel(Guid orderId, CancellationToken ct) =>
        await preorders.CancelAsync(orderId, ct) is { } order
            ? Ok(PreorderView.From(order))
            : Conflict(new { problem = "There is no such order, or it was already collected or cancelled." });
}
