"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./shared.cjs");
const baseline = require("msw"),
  candidate = require(directory("vmsw"));
const baseUrl = "http://localhost:4379";
const root = "/api/mock/records";
async function exercise({ http, HttpResponse, matchRequestUrl }) {
  const observations = [];
  for (const key of [
    "one",
    "42",
    "x%2Fy",
    "n%40example.org",
    "%E2%9C%93",
    "a%25b",
    "x/y",
    "",
    "x/",
  ]) {
    for (const host of [baseUrl, "http://localhost:4380"]) {
      for (const suffix of ["", "?q=x+y#hash", "?sort=asc"]) {
        const match = matchRequestUrl(
          new URL(host + root + "/" + key + suffix),
          root + "/:id",
          baseUrl,
        );
        observations.push([match.matches, { ...match.params }]);
      }
    }
  }
  for (const status of [200, 201, 401, 404]) {
    for (const value of [
      null,
      undefined,
      [],
      { label: "✓" },
      ["alpha", 2],
      false,
    ]) {
      const r = HttpResponse.json(value, {
        status,
        headers: { "X-Example": "custom" },
      });
      observations.push([
        r.status,
        r.statusText,
        Array.from(r.headers).sort(),
        await r.text(),
      ]);
    }
  }
  // Mirror the consumer's method distribution and exercise each registration
  // with a fresh request. The routes and all their data are synthetic.
  const methods = { get: 55, post: 13, put: 18, delete: 14 };
  for (const [method, count] of Object.entries(methods)) {
    for (let i = 0; i < count; i++) {
      const path = root + "/" + i;
      const named = method !== "post" && i % 2 === 0;
      const handler = http[method](
        path + (named ? "/:id" : ""),
        async ({ request, params }) => {
          const data = method === "get" ? null : await request.json();
          return HttpResponse.json(
            {
              params,
              method: request.method,
              query: Object.fromEntries(new URL(request.url).searchParams),
              data,
            },
            { status: method === "post" ? 201 : 200 },
          );
        },
      );
      const request = new Request(
        baseUrl + path + (named ? "/a%2Fb" : "") + "?page=3&sort=a+b",
        {
          method: method.toUpperCase(),
          body: method === "get" ? undefined : JSON.stringify({ position: i }),
        },
      );
      const args = {
        requestId: String(i),
        request,
        resolutionContext: { baseUrl },
      };
      const result = await handler.run(args);
      assert.ok(result?.response);
      observations.push([result.response.status, await result.response.json()]);
      assert.equal(
        await handler.run({
          ...args,
          request: new Request(baseUrl + "/unrelated"),
        }),
        null,
      );
    }
  }
  return observations;
}
async function main() {
  if (process.argv.includes("--chrome")) return require("./browser.cjs").main();
  const { register } = require("./dispatch.cjs");
  for (const [api, router] of [
    [baseline, undefined],
    [candidate, require(directory("vmsw") + "/routes.cjs").router],
  ]) {
    const { probes, check } = register(api, router);
    assert.equal(probes.length, 100);
    for (const probe of probes)
      assert.ok(await check(probe), probe.method + " " + probe.url);
  }
  console.log(
    "All 100 registrations selected the expected handler through the complete registry",
  );
  const reference = await exercise(baseline);
  assert.equal(reference.length, 178);
  assert.deepEqual(await exercise(candidate), reference);
  console.log("100 handler pairs, 54 URL matches and 24 JSON results passed");
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
