# Catering: 72 hours' notice and a 30% deposit

## 72 hours' notice

Catering orders need **72 hours' notice** unless the production lead approves a shorter lead time.

Why: large orders displace a store's regular bake.

Applies to quoting and booking a catering event. The **Catering quote builder** (`bakery-orders`, `src/Catering/Quotes/**`) checks it.

## A 30% deposit secures the booking

A catering booking is not secured until a **30% deposit** is paid.

Applies to booking a catering event. **Catering booking** (`src/Catering/Bookings/**`) only locks in an event once the deposit is paid.
