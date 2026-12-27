"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path");
const { createRequire } = require("node:module");
const { setup, originalPrism, cases } = require("./docs.cjs");
const candidate = process.env.VPM_LEAF_INSTALL
  ? createRequire(path.join(process.env.VPM_LEAF_INSTALL, "package.json"))(
      "vmarked",
    )
  : require("../../packages/vmarked");
const baseline = require("marked").marked;
const samples = cases();
const prism = originalPrism();
function observe(render, s) {
  try {
    return { html: render(s) };
  } catch (error) {
    return { error: error.message.split("\n")[0] };
  }
}
for (const engine of [prism, require("../../packages/vprismjs")]) {
  const control = setup(baseline, engine),
    actual = setup(candidate.marked, engine);
  let successful = 0;
  for (const input of samples) {
    const expected = observe(control, input);
    const result = observe(actual, input);
    assert.deepEqual(
      result,
      expected,
      JSON.stringify({ input, result, expected }),
    );
    if (!expected.error) successful++;
  }
  assert.equal(
    successful,
    engine === prism ? samples.length - 3 : samples.length,
  );
  console.log(
    samples.length,
    "documentation comparisons with",
    engine === prism ? "Prism" : "vprismjs",
    successful,
    "successful renders",
  );
}
