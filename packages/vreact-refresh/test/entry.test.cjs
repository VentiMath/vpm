"use strict";
const { test } = require("node:test"),
  a = require("node:assert/strict");
const plugin = require("vreact-refresh/babel");
test("Babel-only CJS and ESM entry points share the plugin", async () => {
  a.equal(plugin, (await import("vreact-refresh/babel")).default);
  a.throws(() => require("vreact-refresh/runtime"));
});
test("guard the environment and allow Vite to provide the development gate", () => {
  const api = { env: () => "production", types: {} };
  a.throws(() => plugin(api), /development/);
  a.equal(plugin(api, { skipEnvCheck: true }).name, "vreact-refresh");
  a.equal(plugin({ ...api, env: () => "development" }).name, "vreact-refresh");
});
test("separate Babel files never share hook bookkeeping", () => {
  const config = plugin({ env: () => "development", types: {} });
  const first = {},
    second = {};
  config.pre.call(first);
  config.pre.call(second);
  a.notEqual(first.calls, second.calls);
  first.calls.set({}, []);
  a.equal(second.calls.size, 0);
});
test("invalid callback names fail during setup", () => {
  const api = {
    env: () => "development",
    types: { isValidIdentifier: (n) => n === "Refresh" },
  };
  a.throws(() => plugin(api, { refreshReg: "window.x" }), /identifier/);
  a.throws(() => plugin(api, { refreshSig: "x y" }), /identifier/);
  plugin(api, { refreshReg: "Refresh" });
});
