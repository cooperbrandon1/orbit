import type { WebConfig } from "../../config.js";

export interface StockLevel {
  sku: string;
  /** How many the stock service says are left. Missing when its answer couldn't be read. */
  available?: number;
}

const LOW = 5;

/** Turns a stock response body into a StockLevel. */
export function toStockLevel(sku: string, body: unknown): StockLevel {
  const n = (body as { available?: unknown } | null)?.available;
  return typeof n === "number" && Number.isFinite(n) ? { sku, available: Math.max(0, Math.floor(n)) } : { sku };
}

/** How many of a product are left, from the stock service. */
export async function fetchStockLevel(sku: string, config: Pick<WebConfig, "STOCK_BASE_URL">): Promise<StockLevel> {
  const res = await fetch(`${config.STOCK_BASE_URL}/stock/${encodeURIComponent(sku)}`, {
    method: "GET",
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Stock for ${sku} came back ${res.status}.`);
  return toStockLevel(sku, await res.json());
}

/** The badge on a product card: sold out, only a few left, or nothing at all. */
export function stockBadge({ available }: StockLevel): string {
  if (available === undefined || available > LOW) return "";
  if (available === 0) return `<span class="badge badge-sold-out">Sold out</span>`;
  return `<span class="badge badge-low">Only ${available} left</span>`;
}
