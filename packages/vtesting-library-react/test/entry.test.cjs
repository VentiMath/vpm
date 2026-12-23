"use strict";
const { test } = require("node:test");
const a = require("node:assert/strict");
const vm = require("node:vm");
const code = require("node:fs").readFileSync(
  require.resolve("vtesting-library-react"),
  "utf8",
);
// Exercise the entry's runner registration independently of Node/Bun's
// own hooks. The component comparison uses real React and jsdom.
function boot(overrides = {}) {
  const api = { cleanup() {} },
    hooks = {};
  const context = {
    module: {},
    require(id) {
      a.equal(id, "./pure.cjs");
      return api;
    },
    beforeAll: (fn) => (hooks.start = fn),
    afterAll: (fn) => (hooks.end = fn),
    afterEach: (fn) => (hooks.cleanup = fn),
    ...overrides,
  };
  vm.runInNewContext(code, context);
  a.equal(context.module.exports, api);
  return { context, hooks, api };
}
test("registers one cleanup and restores an existing act setting", () => {
  const { context, hooks, api } = boot({
    IS_REACT_ACT_ENVIRONMENT: false,
    teardown: a.fail,
  });
  a.equal(hooks.cleanup, api.cleanup);
  hooks.start();
  a.equal(context.IS_REACT_ACT_ENVIRONMENT, true);
  hooks.end();
  a.equal(context.IS_REACT_ACT_ENVIRONMENT, false);
});
test("teardown fallback and explicit opt-out", () => {
  let registered;
  const { api } = boot({
    afterEach: undefined,
    teardown: (fn) => (registered = fn),
  });
  a.equal(registered, api.cleanup);
  a.deepEqual(
    boot({ process: { env: { RTL_SKIP_AUTO_CLEANUP: "true" } } }).hooks,
    {},
  );
});
test("no global runner required", () => {
  a.deepEqual(boot({ afterEach: undefined, beforeAll: undefined }).hooks, {});
});
