"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path");
require("../firebase-client-conformance/scene.cjs")(
  path.join(__dirname, "build.mjs"),
  (run) => {
    const upstream = run("app");
    assert.equal(upstream.length, 3);
    assert.equal(upstream[0], "logger-check");
    assert.equal(upstream[1][1], "warn");
    assert.match(upstream[1][2], /invalid name/);
    assert.equal(upstream[2][0], "console");
    assert.match(upstream[2].join(" "), /another name/);
    assert.deepEqual(
      run(
        "vpm",
        process.argv[2] ||
          path.resolve(__dirname, "../../packages/vfirebase-logger/index.mjs"),
      ),
      upstream,
    );
    console.log(
      "Chrome: Firebase app and compat registration, shared log level, callback and unsubscribe match.",
    );
  },
);
