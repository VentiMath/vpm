"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/msw-conformance/";
const fixture = require("node:module").createRequire(
  path.resolve(root, dir, "package.json"),
);
const upstream = "msw",
  vpm = "vmsw";
function load(line) {
  return line === upstream ? fixture("msw") : require(root);
}
const origin = "http://localhost:3210",
  route = "/api/mock/rows/:id";
const resolutionContext = { baseUrl: origin };
function dispatch(method) {
  const name =
    method === "GET"
      ? "Read a named record with query"
      : "Update a named record with JSON";
  return {
    name,
    async: true,
    make(line) {
      const { http, HttpResponse } = load(line);
      const handler = http[method.toLowerCase()](
        route,
        async ({ request, params }) => {
          const title =
            method === "GET"
              ? new URL(request.url).searchParams.get("title")
              : (await request.json()).title;
          return HttpResponse.json({ id: params.id, title });
        },
      );
      const options =
        method === "GET"
          ? undefined
          : {
              method,
              body: '{"title":"Example"}',
              headers: { "Content-Type": "application/json" },
            };
      return async () => {
        const request = new Request(
          origin + "/api/mock/rows/a%2Fb?title=Example",
          options,
        );
        const result = await handler.run({
          request,
          requestId: "example",
          resolutionContext,
        });
        return result.response.json();
      };
    },
    validate(value) {
      assert.deepEqual(value, { id: "a/b", title: "Example" });
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      dispatch("GET"),
      dispatch("PUT"),
      {
        name: "Dispatch across 100 registered handlers",
        async: true,
        make(line) {
          const { register } = fixture("./dispatch.cjs");
          const { probes, check } = register(
            load(line),
            line === upstream
              ? undefined
              : require(path.join(root, "routes.cjs")).router,
          );
          // Sample the beginning, middle and end of each verb group equally.
          const selection = probes.filter((item) => item.sample);
          let cursor = 0;
          return () => check(selection[cursor++ % selection.length]);
        },
        validate(value) {
          assert.equal(value, true);
        },
      },
      {
        name: "Create JSON response with custom header",
        make(line) {
          const { HttpResponse } = load(line);
          const data = { title: "Name ✓", id: 3 };
          return () =>
            HttpResponse.json(data, {
              status: 201,
              headers: { "X-Result": "created" },
            });
        },
        validate(response) {
          assert.equal(response.headers.get("x-result"), "created");
          assert.equal(response.statusText, "Created");
          assert.equal(
            response.headers.get("content-length"),
            String(
              new TextEncoder().encode(
                JSON.stringify({ title: "Name ✓", id: 3 }),
              ).length,
            ),
          );
        },
      },
    ],
    files: [
      "index.cjs",
      "routes.cjs",
      "browser.cjs",
      "mockServiceWorker.js",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "package-lock.json",
      dir + "dispatch.cjs",
      "../vmswjs-interceptors/index.cjs",
      "../vstatuses/index.js",
      "../vstatuses/codes.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
