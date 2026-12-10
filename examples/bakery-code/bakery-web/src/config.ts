/** The base addresses bakery-web calls, read from environment variables of the same names. Set per environment. */
export interface WebConfig {
  ORDERS_BASE_URL: string;
  STOCK_BASE_URL: string;
  PORT: number;
}

const REQUIRED = ["ORDERS_BASE_URL", "STOCK_BASE_URL"] as const;

/** Builds the config from an environment. server.ts passes in process.env. */
export function readConfig(env: Record<string, string | undefined>): WebConfig {
  const missing = REQUIRED.filter((k) => !env[k]);
  if (missing.length) throw new Error(`Set ${missing.join(" and ")} before starting bakery-web.`);
  const base = (k: (typeof REQUIRED)[number]) => env[k]!.replace(/\/+$/, "");
  return {
    ORDERS_BASE_URL: base("ORDERS_BASE_URL"),
    STOCK_BASE_URL: base("STOCK_BASE_URL"),
    PORT: Number(env.PORT ?? 3000),
  };
}
