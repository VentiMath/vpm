"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "..");
const fixture = path.resolve(root, "../../scripts/ky-conformance");
require(path.join(fixture, "check-controls.cjs")).check();

const cases = [
  ["GET with query and request hooks", 200, { id: "a+b & c" }],
  ["POST JSON and read response", 201, { name: "Ada" }],
  ["Read signup validation error", 400, { fields: { name: "required" } }],
].map(([name, status, expected]) => ({
  name,
  async: true,
  async make(file) {
    const { default: ky, HTTPError } = await import(pathToFileURL(file));
    const api = ky.create({
      prefixUrl: "https://example.test/api",
      retry: { limit: 2, methods: ["get", "put", "delete"] },
      hooks: {
        beforeRequest: [
          (request) => request.headers.set("x-client", "panel"),
          async (request) => {
            if (!request.headers.has("x-client")) throw Error("missing header");
          },
        ],
      },
      fetch: async (request) => {
        if (status === 200)
          return Response.json({
            id: new URL(request.url).searchParams.get("id"),
          });
        const body = await request.json();
        return Response.json(
          body.name ? body : { fields: { name: "required" } },
          { status },
        );
      },
    });
    if (status === 200)
      return async () =>
        (await api.get("items", { searchParams: { id: "a+b & c" } })).json();
    if (status === 201)
      return () => api.post("signup", { json: { name: "Ada" } }).json();
    return async () => {
      try {
        await api.post("signup", { json: { name: "" } });
      } catch (error) {
        if (!(error instanceof HTTPError) || error.response.status !== 400)
          throw error;
        return error.response.json();
      }
      throw Error("expected HTTP 400");
    };
  },
  validate(value) {
    assert.deepEqual(value, expected);
  },
}));

require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: path.join(fixture, "node_modules/ky-app/distribution/index.js"),
    vpm: path.join(root, "legacy.mjs"),
    cases,
    files: [
      "client.cjs",
      "legacy.cjs",
      "legacy.mjs",
      "package.json",
      "PROVENANCE.json",
      "bench/application.cjs",
      "../../scripts/ky-conformance/check-controls.cjs",
      "../../scripts/ky-conformance/provenance.json",
      "../../scripts/ky-conformance/package-lock.json",
      "../../scripts/ky-conformance/node_modules/ky-app",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
