"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/msw-conformance/";
const fixture = require("node:module").createRequire(
  path.resolve(root, dir, "package.json"),
);
const upstream = "@mswjs/interceptors",
  vpm = "vmswjs-interceptors";
const url = "https://preview.example:8080/api/mock/items/a%2Fb";
const input = new URL(url + "?q=test#top");
let active;
function mock(method) {
  return {
    name: "Mock " + method + " and read JSON",
    async: true,
    make(line) {
      active?.dispose();
      const { FetchInterceptor } =
        line === upstream
          ? fixture(upstream + "/fetch")
          : require("../fetch.cjs");
      active = new FetchInterceptor();
      active.on("request", async ({ controller, request }) => {
        const record =
          method === "GET" ? { title: "Sample" } : await request.json();
        controller.respondWith(Response.json(record));
      });
      active.apply();
      const init = {
        method,
        body:
          method === "GET" ? undefined : JSON.stringify({ title: "Sample" }),
      };
      return async () => (await fetch(input.href, init)).json();
    },
    validate(output) {
      assert.deepEqual(output, { title: "Sample" });
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      {
        name: "Clean a route URL",
        make(line) {
          const { getCleanUrl } =
            line === upstream ? fixture(upstream) : require(root);
          return () => getCleanUrl(input);
        },
        validate(s) {
          assert.equal(s, url);
        },
      },
      mock("GET"),
      mock("POST"),
    ],
    files: [
      "index.cjs",
      "fetch.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
