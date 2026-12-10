import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { includesText, readable, readIncludes, type SourceFile } from "../src/includes.js";
import { listCodeFiles } from "../src/survey.js";
import { load } from "../src/load.js";
import { EXAMPLE } from "./helpers.js";

const CODE = fileURLToPath(new URL("../../examples/bakery-code", import.meta.url));
const repoFiles = (repo: string): SourceFile[] =>
  listCodeFiles(join(CODE, repo)).filter(readable).map((path) => ({ repo, path, text: readFileSync(join(CODE, repo, path), "latin1") }));

test("file includes resolve against the including file, virtual ones through a mapping, without regard to case", () => {
  const files: SourceFile[] = [
    { repo: "Site", path: "pages/a.asp", text: '<!--#include file="../inc/Helpers.asp"-->\n<!-- #include virtual="/shared/common.inc" -->\n<!--#include virtual="/legal/terms.asp"-->' },
    { repo: "Site", path: "inc/helpers.asp", text: '<!--#include file="missing.asp"-->' },
    { repo: "Shared", path: "common.inc", text: "<% Sub X() : End Sub %>" },
  ];
  const r = readIncludes("Site", files, [{ prefix: "/shared", repo: "Shared" }]);
  const t = (path: string) => r.lines.filter((l) => l.path === path).map((l) => (l.target && "path" in l.target ? `${l.target.repo}/${l.target.path}` : l.question!.split(" ")[0] + " ?"));
  assert.deepEqual(t("pages/a.asp"), ["Site/inc/helpers.asp", "Shared/common.inc", "pages/a.asp ?"]);
  assert.deepEqual(t("inc/helpers.asp"), ["inc/helpers.asp ?"]);
  assert.deepEqual(r.unmapped, ["/legal"]);
  assert.match(includesText(r), /Which folder is \/legal\? \(orbit includes --map \/legal=<folder>\)/);
  assert.deepEqual(r.libraries.map((x) => `${x.repo}/${x.path}`), ["Shared/common.inc", "Site/inc/helpers.asp"]);
});

test("includes of includes are followed into other repos, so a page's whole footprint is known", () => {
  const files: SourceFile[] = [
    { repo: "Site", path: "a.asp", text: '<!--#include virtual="/lib/outer.asp"-->' },
    { repo: "Lib", path: "outer.asp", text: '<!--#include file="inner.asp"-->' },
    { repo: "Lib", path: "inner.asp", text: '<!--#include file="outer.asp"-->' },
  ];
  const r = readIncludes("Site", files, [{ prefix: "/lib", repo: "Lib" }]);
  // A loop between two includes is followed once and doesn't hang.
  assert.deepEqual(r.libraries.map((x) => [x.path, x.includedBy]), [["inner.asp", ["Site/a.asp"]], ["outer.asp", ["Site/a.asp"]]]);
});

test("project and DLL references and COM objects are read; Windows' own components and framework assemblies are not", () => {
  const files: SourceFile[] = [
    { repo: "App", path: "Web/Web.vbproj", text: '<ProjectReference Include="..\\Core\\Core.vbproj" />\n<Reference Include="System.Web" />\n<Reference Include="Shop.Common, Version=1.0.0.0"><HintPath>..\\lib\\Shop.Common.dll</HintPath></Reference>' },
    { repo: "App", path: "Core/Core.vbproj", text: "<Project />" },
    { repo: "App", path: "Web/page.asp", text: 'Set rs = Server.CreateObject("ADODB.Recordset")\nSet p = Server.CreateObject("Shop.LabelPrinter")' },
  ];
  const r = readIncludes("App", files, []);
  const kinds = r.lines.map((l) => `${l.kind}: ${l.target && "path" in l.target ? l.target.path : l.target && "progId" in l.target ? l.target.progId : l.assembly}`);
  assert.deepEqual(kinds.sort(), ["com object: Shop.LabelPrinter", "dll reference: Shop.Common", "project reference: Core/Core.vbproj"]);
});

test("the bakery's legacy code: every planted include and reference is found, and nothing secret comes out", () => {
  const files = ["TradeDesk", "Includes", "PriceBook", "RecipeBook"].flatMap(repoFiles);
  const maps = [{ prefix: "/includes", repo: "Includes" }, { prefix: "/tradedesk", repo: "TradeDesk" }];
  const desk = readIncludes("TradeDesk", files, maps);
  assert.ok(desk.libraries.some((x) => x.repo === "Includes" && x.path === "inc_validation.asp"), "inc_validation.asp is built in");
  assert.ok(desk.lines.some((l) => l.question?.includes("/legal/inc_terms.asp")), "the include no repo has is a question");
  assert.ok(desk.lines.some((l) => l.target && "progId" in l.target && l.target.progId === "BakeryCOM.LabelPrinter"));
  assert.ok(desk.holdsConnection.some((x) => x.path === "conn.asp"));
  const book = readIncludes("PriceBook", files, maps);
  assert.ok(book.lines.some((l) => l.target && "path" in l.target && l.target.repo === "TradeDesk" && l.target.path === "inc/inc_pricing.asp"), "the Price book reaches into the Trade desk");
  const recipes = readIncludes("RecipeBook", files, maps);
  assert.deepEqual(recipes.lines.map((l) => l.assembly), ["Bakery.Common"]);
  for (const r of [desk, book, recipes]) {
    const out = JSON.stringify(r) + includesText(r);
    for (const secret of ["Cr0issant", "Sourd0ugh", "Password=", "Data Source=D:"]) assert.ok(!out.includes(secret), `${r.repo} printed ${secret}`);
  }
});

test("JS and TS imports resolve to files, packages are named, and path aliases become a question", () => {
  const files: SourceFile[] = [
    { repo: "Web", path: "src/app.ts", text: 'import { a } from "./lib/a.js";\nimport type { B } from "../shared/b";\nimport x from "@acme/ui/button";\nconst y = require("lodash");\nimport z from "@/components/z";\nimport fs from "node:fs";\nexport * from "./lib";' },
    { repo: "Web", path: "src/lib/a.ts", text: "export const a = 1;" },
    { repo: "Web", path: "src/lib/index.ts", text: "export {};" },
    { repo: "Web", path: "shared/b.tsx", text: "export type B = {};" },
  ];
  const r = readIncludes("Web", files, []);
  const got = r.lines.map((l) => (l.kind === "package" ? `package ${l.packageName}` : l.target && "path" in l.target ? `${l.kind} ${l.target.path}` : `? ${l.question}`));
  assert.deepEqual(got.sort(), ["import shared/b.tsx", "import src/lib/a.ts", "import src/lib/index.ts", "package @acme/ui", "package lodash"]);
  assert.deepEqual(r.aliases, ["@/"]);
  assert.match(includesText(r), /src\/ → shared\/  ← 1/);
});

test("pages' scripts and stylesheets resolve like includes; outside addresses are skipped", () => {
  const files: SourceFile[] = [
    { repo: "Site", path: "default.asp", text: '<script src="/js/common.js"></script><script src="https://cdn.example/x.js"></script><link rel="stylesheet" href="css/site.css?v=2">' },
    { repo: "Site", path: "css/site.css", text: '@import url("base.css");' },
    { repo: "Site", path: "css/base.css", text: "" },
    { repo: "Shared", path: "common.js", text: "" },
  ];
  const r = readIncludes("Site", files, [{ prefix: "/js", repo: "Shared" }]);
  const got = r.lines.map((l) => `${l.kind} ${l.target && "path" in l.target ? `${l.target.repo}/${l.target.path}` : l.question}`);
  // /js is the Shared repo, so /js/common.js is its common.js; the CDN script isn't anyone's code here.
  assert.deepEqual(got.sort(), ["script Shared/common.js", "stylesheet Site/css/base.css", "stylesheet Site/css/site.css"]);
  assert.ok(!got.some((x) => x.includes("cdn.example")));
});

test("web addresses recorded in orbit.config.yaml load, so a survey resolves virtual includes on its own", () => {
  const repo = load(EXAMPLE);
  assert.deepEqual(repo.config.web_addresses, { "/includes": "Includes", "/tradedesk": "TradeDesk" });
});
