"use strict";
const { Decoration, DecorationSet } = require("./decorations.cjs");
const EditorView = require("./editor.cjs")(
  require("prosemirror-model"),
  require("prosemirror-state"),
);
module.exports = { Decoration, DecorationSet, EditorView };
