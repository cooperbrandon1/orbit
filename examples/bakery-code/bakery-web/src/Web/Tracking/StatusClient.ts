import type { WebConfig } from "../../config.js";

export type Stage = "received" | "baking" | "ready" | "out_for_delivery" | "delivered" | "cancelled";
const STAGES: readonly string[] = ["received", "baking", "ready", "out_for_delivery", "delivered", "cancelled"];

/** An order's status as the orders service reports it. */
export interface OrderStatus {
  orderId: string;
  stage: Stage;
  storeName: string;
  storeTimeZone: string;
  /** The bake day, YYYY-MM-DD. */
  bakeDay: string;
  /** When the delivery window opens (ISO 8601). Missing for pickup orders and before a route is planned. */
  deliveryWindowStart?: string;
}

/** Checks a status response body and turns it into an OrderStatus. Throws on anything it doesn't recognize. */
export function parseStatus(body: unknown): OrderStatus {
  const b = (body ?? {}) as Record<string, unknown>;
  const text = (key: string): string => {
    const v = b[key];
    if (typeof v !== "string" || !v) throw new Error(`Order status has no ${key}.`);
    return v;
  };
  const stage = text("stage");
  if (!STAGES.includes(stage)) throw new Error(`Unknown order stage "${stage}".`);
  return {
    orderId: text("orderId"),
    stage: stage as Stage,
    storeName: text("storeName"),
    storeTimeZone: text("storeTimeZone"),
    bakeDay: text("bakeDay"),
    deliveryWindowStart: typeof b.deliveryWindowStart === "string" ? b.deliveryWindowStart : undefined,
  };
}

/** Asks the orders service where an order is. Undefined when there is no such order. */
export async function fetchStatus(id: string, config: Pick<WebConfig, "ORDERS_BASE_URL">): Promise<OrderStatus | undefined> {
  const res = await fetch(`${config.ORDERS_BASE_URL}/api/preorders/${encodeURIComponent(id)}/status`, {
    method: "GET",
    headers: { accept: "application/json" },
  });
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`Order status for ${id} came back ${res.status}.`);
  return parseStatus(await res.json());
}
