"use strict";
const api = require("./pure.cjs");
if (!globalThis.process?.env?.RTL_SKIP_AUTO_CLEANUP) {
  const { afterEach, teardown, beforeAll, afterAll } = globalThis;
  if (typeof afterEach === "function") afterEach(api.cleanup);
  else if (typeof teardown === "function") teardown(api.cleanup);
  if (typeof beforeAll === "function" && typeof afterAll === "function") {
    let prior;
    beforeAll(() => {
      prior = globalThis.IS_REACT_ACT_ENVIRONMENT;
      globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    });
    afterAll(() => {
      globalThis.IS_REACT_ACT_ENVIRONMENT = prior;
    });
  }
}
module.exports = api;
