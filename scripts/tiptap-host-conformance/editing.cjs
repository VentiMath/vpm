"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const local = (file) => path.resolve(__dirname, "../../packages", file);

// All editor components need the same plugin keys, selection registry and
// transaction classes. The ESM facade imports this same CommonJS runtime.
function aliases() {
  return {
    "prosemirror-keymap": local("vprosemirror-keymap/index.mjs"),
    "vprosemirror-keymap": local("vprosemirror-keymap/index.cjs"),
    "w3c-keyname": local("vw3c-keyname/index.mjs"),
    "vw3c-keyname": local("vw3c-keyname/index.cjs"),
    "prosemirror-history": local("vprosemirror-history/index.mjs"),
    "rope-sequence": local("vrope-sequence/index.mjs"),
    "vrope-sequence": local("vrope-sequence/index.cjs"),
    "prosemirror-state": local("vprosemirror-state/index.mjs"),
    "prosemirror-schema-list": local("vprosemirror-schema-list/index.mjs"),
    "prosemirror-commands": local("vprosemirror-commands/index.mjs"),
    "vprosemirror-transform": local("vprosemirror-transform/index.cjs"),
    "vprosemirror-state": local("vprosemirror-state/index.cjs"),
    orderedmap: local("vorderedmap/index.mjs"),
    vorderedmap: local("vorderedmap/index.cjs"),
    "prosemirror-model": local("vprosemirror-model/index.mjs"),
    "vprosemirror-model": local("vprosemirror-model/index.cjs"),
    "prosemirror-transform": local("vprosemirror-transform/index.mjs"),
  };
}
function verify(inputs) {
  for (const file of [
    "vprosemirror-state/state.cjs",
    "vprosemirror-state/plugin.cjs",
    "vprosemirror-state/selection.cjs",
    "vprosemirror-state/transaction.cjs",
    "vprosemirror-keymap/index.cjs",
    "vw3c-keyname/index.cjs",
    "vprosemirror-history/index.cjs",
    "vrope-sequence/index.cjs",
    "vprosemirror-schema-list/index.cjs",
    "vprosemirror-commands/join.cjs",
    "vorderedmap/index.cjs",
    "vprosemirror-model/core.cjs",
    "vprosemirror-transform/steps.cjs",
  ])
    assert.equal(inputs.filter((f) => f.endsWith(file)).length, 1, file);
  assert(
    !inputs.some((f) =>
      /node_modules\/(?:orderedmap|rope-sequence|w3c-keyname|prosemirror-(?:commands|history|keymap|model|state|transform|schema-list))\//.test(
        f,
      ),
    ),
  );
}
module.exports = { aliases, verify };
