"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path");
require("../firebase-client-conformance/scene.cjs")(
  path.join(__dirname, "build.mjs"),
  (run) => {
    const vpm = run("vpm", "vpm");
    assert.deepEqual(vpm, run("app", "@stylexjs/stylex"));
    assert.deepEqual(
      vpm.map((s) => s.clicks),
      [1, 2, 2, 2, 3, 4, 5],
    );
    assert.equal(vpm[0].direction, "row");
    assert.equal(vpm[3].direction, "column");
    assert.ok(vpm.every((s) => s.same && s.layout === "flex"));
    assert.equal(vpm[1].focused, true);
    assert.equal(vpm[4].variable.trim(), "10");
    console.log("7 matching Chrome scenes with real Astryx components and CSS");
  },
);
