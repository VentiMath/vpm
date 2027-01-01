"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http");
const { toolkit, directory, chrome } = require("./shared.cjs");

function build(local) {
  // Consumer builds must exercise the public export map. The workspace
  // comparison can still load source directly before the package is packed.
  const consumer = local && process.env.VPM_LEAF_INSTALL;
  const name = consumer ? "vmsw" : "msw";
  const code = toolkit("esbuild").buildSync({
    stdin: {
      resolveDir: consumer || __dirname,
      contents: `export {setupWorker} from "${name}/browser";export {http,HttpResponse} from "${name}";`,
    },
    platform: "browser",
    format: "iife",
    globalName: "api",
    bundle: true,
    write: false,
    alias:
      local && !consumer
        ? {
            "msw/browser": directory("vmsw") + "/browser.mjs",
            msw: directory("vmsw") + "/index.mjs",
          }
        : {},
    define: { "process.env.NODE_ENV": '"development"' },
  });
  return code.outputFiles[0].text;
}
async function serve(run) {
  const server = http.createServer(async (req, res) => {
    if (req.url === "/mockServiceWorker.js") {
      res.writeHead(200, {
        "content-type": "text/javascript",
        "cache-control": "no-cache",
      });
      res.end(fs.readFileSync(run.script));
      return;
    }
    if (req.url === "/") {
      res.writeHead(200, { "content-type": "text/html" });
      res.end("<!doctype html><title>Mock checks</title>");
      return;
    }
    let body = "";
    for await (const chunk of req) body += chunk;
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ network: true, method: req.method, body }));
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    origin: "http://127.0.0.1:" + server.address().port,
    close: () => server.close(),
  };
}
async function prepare({ fallback, local }) {
  if (fallback)
    Object.defineProperty(navigator, "serviceWorker", { value: undefined });
  const { http, HttpResponse, setupWorker } = window.api;
  const root = "/api/mock/rows";
  const record = new Map();
  const worker = setupWorker(
    http.get(root, ({ request }) =>
      HttpResponse.json({ query: new URL(request.url).searchParams.get("q") }),
    ),
    http.get(root + "/:id", ({ params }) =>
      record.has(params.id)
        ? HttpResponse.json(record.get(params.id))
        : HttpResponse.json({ missing: params.id }, { status: 404 }),
    ),
    http.post(root, async ({ request }) => {
      const row = await request.json();
      record.set(row.id, row);
      return HttpResponse.json(row, {
        status: 201,
        headers: { "X-Result": "created" },
      });
    }),
    http.put(root + "/:id", async ({ request, params }) => {
      const row = await request.json();
      record.set(params.id, row);
      return HttpResponse.json(row);
    }),
    http.delete(root + "/:id", ({ params }) =>
      HttpResponse.json({ deleted: record.delete(params.id) }),
    ),
    http.get("/api/mock/error", () =>
      HttpResponse.json({ error: "Unavailable" }, { status: 401 }),
    ),
  );
  const options = {
    quiet: true,
    onUnhandledRequest: "bypass",
    serviceWorker: {
      url: new URL("/mockServiceWorker.js", location.origin).href,
    },
  };
  window.worker = worker;
  window.options = options;
  const start = worker.start(options);
  if (local && worker.start(options) !== start)
    throw Error("Duplicate startup");
  const reg = await start;
  return Boolean(reg);
}
async function flow() {
  const out = [],
    id = "n/♥";
  async function ask(path, method = "GET", body) {
    const response = await fetch(
      new Request(new URL(path, location.href), {
        method,
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      }),
    );
    return [
      response.status,
      response.statusText,
      response.headers.get("content-type"),
      response.headers.get("X-Result"),
      await response.json(),
    ];
  }
  const root = "/api/mock/rows",
    key = root + "/" + encodeURIComponent(id);
  out.push(await ask(root + "?q=blue+sky"));
  out.push(await ask(key));
  out.push(await ask(root, "POST", { id, title: "First" }));
  out.push(await ask(key));
  out.push(await ask(key, "PUT", { id, title: "Second ✓" }));
  out.push(await ask(key + "/"));
  out.push(await ask(key, "DELETE"));
  out.push(await ask(key));
  out.push(await ask("/api/mock/error"));
  out.push(await ask("/api/mock/unmatched", "POST", { value: 3 }));
  out.push(await ask("/outside", "PUT", { note: "pass" }));
  out.push(
    await Promise.all(
      Array.from({ length: 16 }, (_, i) => ask(root + "?q=" + i)),
    ),
  );
  return out;
}
// On a fresh document the app retires a prior development registration,
// then restarts the worker on the preview origin.
async function reloadWorker(page, local, standalone) {
  await page.reload();
  const retired = await page.evaluate(async () => {
    const regs = await navigator.serviceWorker.getRegistrations();
    const matches = regs.filter(
      (r) =>
        r.active?.scriptURL ===
        new URL("/mockServiceWorker.js", location.href).href,
    );
    return Promise.all(matches.map((r) => r.unregister()));
  });
  // The original script can unregister itself when the last client
  // closes. Our worker leaves the registration for the next tab.
  if (standalone) assert.deepEqual(retired, [true]);
  assert.ok(retired.length <= 1);
  assert.equal(
    await page.evaluate(
      async () => (await navigator.serviceWorker.getRegistrations()).length,
    ),
    0,
  );
  await page.addScriptTag({ content: build(local) });
  assert.equal(await page.evaluate(prepare, { local, fallback: false }), true);
  const rows = await page.evaluate(async () => {
    // Preserve method, body and query while moving the mock URL to this
    // tab's port. No request is ever sent to the example origin.
    const original = new Request("https://app.example/api/mock/rows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: "preview", title: "New" }),
    });
    const path = new URL(original.url).pathname;
    const write = await fetch(
      new Request(new URL(path, location.href), original),
    );
    const [read, filtered] = await Promise.all([
      fetch(path + "/preview"),
      fetch(path + "?q=a%2Bb"),
    ]);
    return [
      write.status,
      await read.json(),
      await filtered.json(),
      (await navigator.serviceWorker.getRegistrations()).length,
    ];
  });
  assert.deepEqual(rows, [
    201,
    { id: "preview", title: "New" },
    { query: "a+b" },
    1,
  ]);
}

async function main() {
  const browser = await chrome();
  const legacy = path.resolve(
    __dirname,
    "node_modules/msw/lib/mockServiceWorker.js",
  );
  const own = path.join(directory("vmsw"), "mockServiceWorker.js");
  const host = { script: legacy },
    server = await serve(host);
  try {
    let baseline;
    for (const [label, local, script, fallback] of [
      ["control", false, legacy, false],
      ["existing worker", true, legacy, false],
      ["VPM worker", true, own, false],
      ["Fetch fallback", true, own, true],
    ]) {
      host.script = script;
      const context = await browser.newContext();
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(server.origin);
      await page.addScriptTag({ content: build(local) });
      assert.equal(
        await page.evaluate(prepare, { fallback, local }),
        !fallback,
      );
      const results = await page.evaluate(flow);
      assert.deepEqual(results[0][4], { query: "blue sky" });
      assert.deepEqual(
        results.slice(0, 11).map((a) => a[0]),
        [200, 404, 201, 200, 200, 200, 200, 404, 401, 200, 200],
      );
      assert.equal(results[9][4].body, '{"value":3}');
      assert.equal(results[10][4].network, true);
      assert.equal(results[11].length, 16);
      if (!baseline) baseline = results;
      else assert.deepEqual(results, baseline);
      if (local) {
        if (!fallback) {
          const other = await context.newPage();
          await other.goto(server.origin);
          assert.ok(
            await other.evaluate(
              async () =>
                (await (await fetch("/api/mock/rows")).json()).network,
            ),
          );
          await other.close();
        }
        await page.evaluate(() => window.worker.stop());
        assert.ok(
          await page.evaluate(
            async () => (await (await fetch("/api/mock/rows")).json()).network,
          ),
        );
        await page.evaluate(async () => {
          await window.worker.start(window.options);
        });
        assert.deepEqual(await page.evaluate(flow), baseline);
      }
      if (!fallback) await reloadWorker(page, local, script === own);
      assert.deepEqual(errors, []);
      console.log(label, "browser flow passed");
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}
module.exports = { main, serve, build };
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
