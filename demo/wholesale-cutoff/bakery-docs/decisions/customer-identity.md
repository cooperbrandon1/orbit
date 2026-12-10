# Customer identity: verified email, not phone

A customer is identified by **verified email**. Phone numbers can be shared within a household and are never used alone to find someone.

Applies to looking up a customer (support agents, on the Store till) and earning loyalty points.

In code: the **Customer lookup** (`bakery-orders`, `src/Support/Customers/**`) and the **Loyalty service** (`src/Loyalty/Service/**`) both follow it.
