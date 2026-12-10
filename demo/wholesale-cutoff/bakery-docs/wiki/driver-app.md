# Driver app

The phone app drivers use to follow their route and record each delivery. We don't have a server listed for it.

## Who uses it and for what

**Delivery drivers**, who take wholesale and catering orders from stores to customers' sites:

- **Follow a delivery route**: see the stops for a run in order, and reach every stop inside its promised window.
- **Confirm a delivery**: mark that an order was handed over, to prove delivery and tell the customer it arrived.

## What it's built from

Both in `bakery-orders`.

### Driver app (`src/Delivery/DriverApp/**`)

The mobile app itself. It uses the Route planner and **TextBell** (the SMS provider). It calls `GET /health`.

### Route planner (`src/Delivery/Routing/**`)

Orders delivery stops so each lands inside its window, using **MapGrid**, the routing service.

## Rules that apply here

- Deliveries are promised as a **two-hour window**, never an exact time. The Route planner works to that window.

## Open questions

- The order tracking page on the Online shop tells customers their delivery arrives within a 90-minute window. Is the promised window still two hours, or did it change to 90 minutes?
