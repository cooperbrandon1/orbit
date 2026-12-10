import type { OrderStatus } from "./StatusClient.js";
import { STAGE_LINES, TRACKING_COPY, fill } from "./TrackingCopy.js";

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const time = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone }).format(new Date(iso));

const day = (ymd: string) =>
  new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${ymd}T12:00:00Z`));

/** The line under the order number: where the order is now, with times in the store's time zone. */
export function stageLine(s: OrderStatus): string {
  if (s.stage === "out_for_delivery" && !s.deliveryWindowStart) return TRACKING_COPY.onTheWay;
  return fill(STAGE_LINES[s.stage], {
    store: s.storeName,
    bakeDay: day(s.bakeDay),
    ...(s.deliveryWindowStart ? { windowStart: time(s.deliveryWindowStart, s.storeTimeZone) } : {}),
  });
}

const page = (body: string) => `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${TRACKING_COPY.title}</title><link rel="stylesheet" href="/static/shop.css"></head>
<body><main class="tracking"><h1>${TRACKING_COPY.title}</h1>${body}</main></body>
</html>`;

export const trackingPage = (s: OrderStatus): string =>
  page(`<p class="order">${TRACKING_COPY.orderLabel} ${escape(s.orderId)}</p>
<p class="stage stage-${s.stage}">${escape(stageLine(s))}</p>`);

export const messagePage = (text: string): string => page(`<p>${escape(text)}</p>`);
