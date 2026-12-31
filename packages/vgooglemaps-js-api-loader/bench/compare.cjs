"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { createRequire } = require("node:module");
const fixture = createRequire(
  path.resolve(
    __dirname,
    "../../../scripts/google-maps-conformance/package.json",
  ),
);
const { run } = require("../../../scripts/bench-process.cjs");
require("../../../scripts/check-bun.cjs");
const options = {
  id: "google-map-script",
  apiKey: "fixture-key",
  version: "weekly",
  libraries: ["maps"],
  language: "en",
  region: "US",
};
const google = {
  maps: { version: "weekly", Map: class {}, importLibrary: async () => ({}) },
};
globalThis.window = globalThis;
globalThis.document = { defaultView: globalThis };
globalThis.google = google;
run({
  root: path.resolve(__dirname, ".."),
  upstream: "loader-app",
  vpm: "../../packages/vgooglemaps-js-api-loader",
  files: [
    "index.cjs",
    "package.json",
    "PROVENANCE.json",
    "bench/compare.cjs",
    "../../scripts/google-maps-conformance/package-lock.json",
  ],
  cases: [
    {
      name: "Configure an existing page",
      make(line) {
        const { Loader } = fixture(line);
        return () => new Loader(options);
      },
      validate(x) {
        assert.equal(typeof x.load, "function");
      },
    },
    {
      name: "Await a ready map",
      async: true,
      async make(line) {
        const loader = new (fixture(line).Loader)(options);
        await loader.load();
        return () => loader.load();
      },
      validate(x) {
        assert.equal(x, google);
      },
    },
  ],
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
