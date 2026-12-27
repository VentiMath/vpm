"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path");
const { toolkit, directory, chrome } = require("./shared.cjs");
const folder = directory("vmswjs-interceptors");
const base = "@mswjs/interceptors";
// Exercise the original matchRequestUrl with only its URL helper substituted.
function caller(local) {
  const out = toolkit("esbuild").buildSync({
    entryPoints: [
      require
        .resolve("msw")
        .replace(/index\.js$/, "utils/matching/matchRequestUrl.js"),
    ],
    platform: "browser",
    format: "cjs",
    bundle: true,
    write: false,
    metafile: true,
    alias: local ? { [base]: folder } : {},
  });
  if (local)
    assert.ok(
      Object.keys(out.metafile.inputs).some((file) =>
        file.endsWith("vmswjs-interceptors/index.cjs"),
      ),
    );
  const mod = { exports: {} };
  new Function("module", "exports", out.outputFiles[0].text)(mod, mod.exports);
  return mod.exports.matchRequestUrl;
}
async function scene(F) {
  const original = globalThis.fetch;
  const adapter = new F();
  const result = [];
  try {
    adapter.on("request", async ({ request, controller }) => {
      const u = new URL(request.url);
      if (u.pathname.startsWith("/api/mock/")) {
        const body = request.method === "GET" ? null : await request.json();
        controller.respondWith(
          Response.json(
            [
              request.method,
              decodeURIComponent(u.pathname.split("/").pop()),
              u.searchParams.get("q"),
              body,
            ],
            { status: request.method === "POST" ? 201 : 200 },
          ),
        );
      }
    });
    adapter.apply();
    for (const method of ["GET", "POST", "PUT", "DELETE"]) {
      for (const key of [
        "5",
        "A%2Fb",
        "x%20y",
        "one%40example.test",
        "%E2%9C%93",
      ]) {
        const url = "https://fixture.invalid/api/mock/items/" + key + "?q=a+b";
        const response = await fetch(url, {
          method,
          body:
            method === "GET" ? undefined : JSON.stringify({ label: "item" }),
        });
        result.push([response.status, response.url, await response.json()]);
      }
    }
  } finally {
    adapter.dispose();
  }
  if (original !== globalThis.fetch) throw Error("Fetch not restored");
  return result;
}
async function browserCheck() {
  const browser = await chrome();
  try {
    const results = [];
    for (const local of [false, true]) {
      const page = await browser.newPage({ offline: true });
      const src = toolkit("esbuild").buildSync({
        stdin: {
          contents:
            'export {FetchInterceptor} from "@mswjs/interceptors/fetch";',
          resolveDir: __dirname,
        },
        platform: "browser",
        format: "iife",
        globalName: "api",
        bundle: true,
        write: false,
        alias: local
          ? { [base + "/fetch"]: path.join(folder, "fetch.cjs") }
          : {},
        define: { "process.env.NODE_ENV": '"test"' },
      }).outputFiles[0].text;
      await page.addScriptTag({ content: src });
      results.push(
        await page.evaluate("(" + scene.toString() + ")(api.FetchInterceptor)"),
      );
      await page.close();
    }
    assert.deepEqual(results[1], results[0]);
    console.log(
      results[1].length,
      "Chrome mock responses and fetch restoration matched",
    );
  } finally {
    await browser.close();
  }
}
async function check() {
  const original = require(base).getCleanUrl,
    own = require(folder).getCleanUrl;
  const control = caller(false),
    candidate = caller(true);
  let checks = 0;
  for (const origin of [
    "http://localhost:3000",
    "https://preview.example:8443",
    "https://example.test",
  ]) {
    for (const id of [
      "one",
      "one/",
      "2%2F3",
      "user%40example.test",
      "✓",
      "a%20b",
      "",
      "extra/path",
    ]) {
      for (const suffix of ["", "?q=1#hash", "?next=/x/y", "?a=hello+there"]) {
        const u = new URL("/api/mock/items/" + id + suffix, origin);
        for (const full of [true, false])
          assert.equal(own(u, full), original(u, full));
        for (const route of [
          "/api/mock/items/:id",
          "/api/mock/items",
          "/api/mock/other/:id",
        ]) {
          assert.deepEqual(
            candidate(u, route, origin),
            control(u, route, origin),
          );
          checks++;
        }
      }
    }
  }
  const expected = await scene(require(base + "/fetch").FetchInterceptor);
  const actual = await scene(
    require(path.join(folder, "fetch.cjs")).FetchInterceptor,
  );
  assert.equal(actual.length, 20);
  assert.deepEqual(actual, expected);
  console.log(
    checks,
    "MSW URL matches and",
    actual.length,
    "mock responses passed",
  );
}
(process.argv.includes("--chrome") ? browserCheck() : check()).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
