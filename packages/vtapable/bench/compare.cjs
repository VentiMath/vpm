"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  a = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/tailwind-resolve-conformance/";
const upstream = "tapable",
  vpm = "vtapable";
const reference = require(path.join(root, fixture, "node_modules/tapable")),
  candidate = require("../index.cjs");
function chain(api) {
  const h = new api.AsyncSeriesBailHook(["request", "context"], "resolve");
  h.tapAsync({ name: "cache", stage: -10 }, (q, c, cb) => cb());
  h.tapAsync("before", (q, c, cb) => cb());
  h.tapAsync("style", (q, c, cb) => cb(null, q.file));
  h.tapAsync("fallback", () => a.fail());
  return h;
}
const cases = [
  [
    "Register four resolver taps",
    (api) => () => chain(api),
    (h) => a.equal(h.taps.length, 4),
  ],
  [
    "Resolve step",
    (api) => {
      const h = new api.SyncHook(["hook", "request"]);
      const input = { steps: 0 };
      h.tap("trace", (name, req) => req.steps++);
      return () => {
        h.call("style", input);
        return input.steps;
      };
    },
    (n) => a.ok(n > 0),
  ],
  [
    "Bail on third callback",
    (api) => {
      const h = chain(api),
        q = { file: "index.css" },
        context = {};
      let result;
      function done(error, path) {
        if (error) throw error;
        result = path;
      }
      return () => {
        result = null;
        h.callAsync(q, context, done);
        return result;
      };
    },
    (x) => a.equal(x, "index.css"),
  ],
  [
    "Async series result",
    (api) => {
      const h = new api.AsyncSeriesHook(["file"]);
      const value = { calls: 0 };
      h.tapPromise("record", async (obj) => {
        obj.calls++;
      });
      return async () => {
        const n = value.calls;
        await h.promise(value);
        return value.calls - n;
      };
    },
    (n) => a.equal(n, 1),
    true,
  ],
].map(([name, setup, validate, async]) => ({
  name,
  async,
  make: (lib) => setup(lib === upstream ? reference : candidate),
  validate,
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
