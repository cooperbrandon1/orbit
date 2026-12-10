# Delivery windows are two hours

Deliveries are promised as a **two-hour window**, never an exact time.

Applies to following a delivery route, recording a delivery and tracking an order.

In code (`bakery-orders` unless noted):

- **Route planner** (`src/Delivery/Routing/**`) orders stops so each lands inside its window.
- **Order tracking page** (`bakery-web`, `src/Web/Tracking/**`) shows the window to customers.

## This may be out of date

The order tracking page tells customers their delivery arrives within a **90-minute** window. Is the promised window still two hours, or did it change to 90 minutes? Until someone answers, treat the two-hour rule with care.
