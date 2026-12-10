/** What a request path asks for, worked out before anything is fetched. */
export type Route =
  | { page: "tracking"; orderId: string }
  | { page: "stock-badge"; sku: string }
  | { page: "not-found" };

const ID = "([A-Za-z0-9-]{1,40})";

export function route(pathname: string): Route {
  const track = new RegExp(`^/track/${ID}$`).exec(pathname);
  if (track) return { page: "tracking", orderId: track[1] };
  const stock = new RegExp(`^/stock-badge/${ID}$`).exec(pathname);
  if (stock) return { page: "stock-badge", sku: stock[1] };
  return { page: "not-found" };
}
