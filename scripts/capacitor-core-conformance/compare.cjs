"use strict";
const assert = require("node:assert/strict");
module.exports = function compare(run, browser = false) {
  let count = 0;
  for (const platform of ["web", "ios", "android"]) {
    for (const line of ["app", "current"]) {
      const expected = run(line, platform, false),
        actual = run(line, platform, true);
      assert.equal(actual.platform, platform);
      assert.equal(actual.native, platform !== "web");
      assert.equal(actual.shared, true);
      assert.equal(actual.shell, true);
      assert.equal(actual.outstanding, 0);
      assert.equal(
        actual.events.length,
        platform === "ios" ? 2 : platform === "web" ? (browser ? 3 : 2) : 1,
      );
      if (platform === "ios") assert.equal(actual.token.token, "device");
      if (platform === "android")
        assert.equal(actual.token.error, "UNIMPLEMENTED");
      if (platform === "web" && browser) assert.equal(actual.webApp, "boolean");
      assert.deepEqual(
        actual,
        expected,
        line + " " + platform + ": " + JSON.stringify({ expected, actual }),
      );
      count++;
    }
  }
  console.log(
    count +
      " matching platform traces with Capacitor 8.2.0 and 9.2.0" +
      (browser ? " and unchanged App plugins in Chrome" : ""),
  );
};
