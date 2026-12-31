"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const local = (file) => path.resolve(__dirname, "../../packages", file);

// Application code imports via the PM peer. Both the ESM adapter and
// Transform's CommonJS dependency must find the very same model classes.
function aliases(root) {
  // Command modules use require(), but Tiptap imports the ESM state classes.
  // Share the host instance so selections and plugin keys keep their identity.
  const state = path.join(
    path.dirname(require.resolve("prosemirror-state", { paths: [root] })),
    "index.js",
  );
  return {
    "prosemirror-history": local("vprosemirror-history/index.mjs"),
    "vrope-sequence": local("vrope-sequence/index.cjs"),
    "prosemirror-state": state,
    "prosemirror-schema-list": local("vprosemirror-schema-list/index.mjs"),
    "prosemirror-commands": local("vprosemirror-commands/index.mjs"),
    "vprosemirror-transform": local("vprosemirror-transform/index.cjs"),
    "vprosemirror-state": state,
    "prosemirror-model": local("vprosemirror-model/index.mjs"),
    "vprosemirror-model": local("vprosemirror-model/index.cjs"),
    "prosemirror-transform": local("vprosemirror-transform/index.mjs"),
  };
}
function verify(inputs) {
  assert.equal(
    inputs.filter((file) => file.includes("/prosemirror-state/dist/")).length,
    1,
    "single editor state",
  );
  for (const file of [
    "vprosemirror-history/index.cjs",
    "vrope-sequence/index.cjs",
    "vprosemirror-schema-list/index.cjs",
    "vprosemirror-commands/join.cjs",
    "vprosemirror-model/core.cjs",
    "vprosemirror-transform/steps.cjs",
  ])
    assert.equal(inputs.filter((f) => f.endsWith(file)).length, 1, file);
  assert(
    !inputs.some((f) =>
      /node_modules\/prosemirror-(commands|history|model|transform|schema-list)\//.test(
        f,
      ),
    ),
  );
}
module.exports = { aliases, verify };
