"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const local = (file) => path.resolve(__dirname, "../../packages", file);

// Application code imports via the PM peer. Both the ESM adapter and
// Transform's CommonJS dependency must find the very same model classes.
const aliases = {
  "prosemirror-model": local("vprosemirror-model/index.mjs"),
  "vprosemirror-model": local("vprosemirror-model/index.cjs"),
  "prosemirror-transform": local("vprosemirror-transform/index.mjs"),
};
function verify(inputs) {
  for (const file of [
    "vprosemirror-model/core.cjs",
    "vprosemirror-transform/steps.cjs",
  ])
    assert.equal(inputs.filter((f) => f.endsWith(file)).length, 1, file);
  assert(
    !inputs.some((f) =>
      /node_modules\/prosemirror-(model|transform)\//.test(f),
    ),
  );
}
module.exports = { aliases, verify };
