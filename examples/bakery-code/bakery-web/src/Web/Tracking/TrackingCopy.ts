import type { Stage } from "./StatusClient.js";

// Everything a customer reads on the tracking page. Words in braces are filled in by TrackingPage.ts.

export const TRACKING_COPY = {
  title: "Track your order",
  orderLabel: "Order",
  onTheWay: "Your order is on its way.",
  notFound: "We couldn't find that order. Check the order number in your confirmation text.",
  unavailable: "We can't load your order right now. Please try again in a few minutes.",
};

export const STAGE_LINES: Record<Stage, string> = {
  received: "We have your order. It will be baked on {bakeDay}.",
  baking: "Your order is in the oven at {store}.",
  ready: "Your order is ready for pickup at {store}.",
  out_for_delivery: "Your order is on its way and will arrive within a 90-minute window starting at {windowStart}.",
  delivered: "Your order has been delivered. Enjoy!",
  cancelled: "This order was cancelled.",
};

/** Puts values into a line of copy. A word with no value is left in its braces. */
export const fill = (line: string, values: Record<string, string>): string =>
  line.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
