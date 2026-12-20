"use strict";
const assert = require("node:assert/strict");
module.exports = (run) => {
  for (const os of ["web", "ios", "android"]) {
    const actual = run("vpm", os);
    if (os === "web") {
      assert.equal(actual.launch.url, "");
      assert.equal(actual.background.isActive, false);
      assert.deepEqual(actual.codes, Array(4).fill("UNIMPLEMENTED"));
      assert.deepEqual(actual.events, [
        ["appStateChange", { isActive: false }],
        ["pause", null],
        ["appStateChange", { isActive: false }],
        ["pause", null],
        ["appStateChange", { isActive: true }],
        ["resume", null],
      ]);
    } else {
      assert.equal(actual.events.length, 2);
      assert.deepEqual(actual.events[0], actual.launch);
      assert.equal(
        actual.launch.url,
        "https://example.test/start?x=a%2Fb#section",
      );
      assert.equal(actual.events[1].url, "https://external.test/unchanged");
      assert.equal(actual.empty, true);
      assert.equal(actual.code, "UNAVAILABLE");
      assert.equal(actual.outstanding, 0);
    }
    for (const line of ["app", "current"])
      assert.deepEqual(actual, run(line, os), os + " " + line);
  }
  console.log(
    "6 matching App traces against 8.1.1 and 9.0.2 (web, simulated iOS and Android)",
  );
};
