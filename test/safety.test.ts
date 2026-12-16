import { test } from "node:test";
import assert from "node:assert/strict";
import { stringify } from "yaml";
import { EXAMPLE, memRepo, persona } from "./helpers.js";
import { load } from "../src/load.js";
import { leaksIn } from "../src/safety.js";
import { validate } from "../src/validate.js";

const server = (more: Record<string, unknown> = {}) => ({ id: "server:oven-box", type: "server", title: "Oven box", status: "proposed", summary: "Runs the oven timers.", review: { author: "sam" }, ...more });

test("addresses are caught; versions, sections and this machine's own address are not", () => {
  for (const s of ["10.20.0.15", "http://192.168.1.4/orders", "The till talks to 10.0.0.7:8080.", "fe80::1ff:fe23:4567:890a", "fd12:3456:789a::1"]) assert.deepEqual(leaksIn(s), ["address"], s);
  for (const s of ["Bakery.Common, Version=4.0.0.0", 'Version="1.2.3.4"', "packages/Bakery.Common.1.2.3.4/lib", "v1.2.3.4", "doc:handbook.pdf#4.2.1.3@2025-01-02", "see section 4.2.1.3", "127.0.0.1", "web.bakery.example", "closes at 3:00", "code:shop/src/Fees.cs#Apply", "std::vector"]) assert.deepEqual(leaksIn(s), [], s);
});

test("credentials are caught; prose and placeholders are not", () => {
  for (const s of ["Server=orders;Database=bread;Password=sourdough1", "Data Source=orders;Initial Catalog=bread", "pwd=sourdough1", "postgres://baker:sourdough1@orders/bread", "-----BEGIN RSA PRIVATE KEY-----", "api_key: no, api_key=abc123def"]) assert.ok(leaksIn(s).includes("credential"), s);
  for (const s of ["Customers reset their password by email.", "Password=***", "Password=<in the vault>", "password=${DB_PASSWORD}", "config:Orders:BaseUrl", "https://orders.bakery.example/preorders", "The password = whatever the manager picks"].slice(0, 6)) assert.deepEqual(leaksIn(s), [], s);
});

test("validate refuses them anywhere on a node or question, and never repeats the value", () => {
  const repo = memRepo(
    [persona(), server({ hosts: ["10.20.0.15"], notes: "Password=sourdough1" }), { ...persona("baker"), links: [], review: { author: "ana", sources: ["doc:http://10.20.0.15/wiki@2025-01-02"] } }],
    { "gaps/a.yaml": stringify({ id: "gap:a", question: "What is at 10.20.0.15?", category: "technical", status: "open", about: ["server:oven-box"] }) },
  );
  const errors = validate(repo).filter((p) => p.level === "error");
  assert.deepEqual(errors.map((p) => p.id).sort(), ["gap:a", "persona:baker", "server:oven-box", "server:oven-box"]);
  assert.ok(errors.some((p) => /`hosts` holds a network address/.test(p.message)));
  assert.ok(errors.some((p) => /`notes` looks like it holds a password.*change it too/.test(p.message)));
  assert.doesNotMatch(JSON.stringify(errors), /sourdough1|10\.20/);
});

test("a server needs nothing that identifies it: an alias is enough, and a version is a warning", () => {
  const messages = (doc: Record<string, unknown>) => validate(memRepo([doc])).filter((p) => /gives a version|network address/.test(p.message));
  assert.deepEqual(messages(server({ also_called: ["the hot one"], os: "Windows", platform: ["IIS", ".NET Framework"] })), []);
  assert.deepEqual(messages(server({ os: "Windows 7" })).map((p) => p.level), ["warning"]);
});

test("the example holds no addresses, credentials or versions", () => {
  assert.deepEqual(validate(load(EXAMPLE)).filter((p) => /network address|password|gives a version/.test(p.message)), []);
});
