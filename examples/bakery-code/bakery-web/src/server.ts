import { createServer, type ServerResponse } from "node:http";
import { readConfig } from "./config.js";
import { route } from "./routes.js";
import { fetchStatus } from "./Web/Tracking/StatusClient.js";
import { TRACKING_COPY } from "./Web/Tracking/TrackingCopy.js";
import { messagePage, trackingPage } from "./Web/Tracking/TrackingPage.js";
import { fetchStockLevel, stockBadge } from "./Web/Stock/StockBadge.js";

// The only file that reads the environment, listens on a port or logs. Everything it renders comes from pure functions.
const config = readConfig(process.env);

const send = (res: ServerResponse, status: number, html: string) => {
  res.writeHead(status, { "content-type": "text/html; charset=utf-8" });
  res.end(html);
};

createServer(async (req, res) => {
  const r = route(new URL(req.url ?? "/", "http://localhost").pathname);
  if (r.page === "not-found") return send(res, 404, "Not found");
  if (r.page === "stock-badge") {
    // A badge that can't load is left off the product card instead of breaking it.
    return send(res, 200, await fetchStockLevel(r.sku, config).then(stockBadge, () => ""));
  }
  try {
    const status = await fetchStatus(r.orderId, config);
    send(res, status ? 200 : 404, status ? trackingPage(status) : messagePage(TRACKING_COPY.notFound));
  } catch (err) {
    console.error(err);
    send(res, 502, messagePage(TRACKING_COPY.unavailable));
  }
}).listen(config.PORT, () => console.log(`bakery-web listening on port ${config.PORT}`));
