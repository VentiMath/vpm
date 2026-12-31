"use strict";
const { Decoration, DecorationSet } = require("./decorations.cjs");
const EditorView = require("./editor.cjs")(
  require("vprosemirror-model"),
  require("vprosemirror-state"),
);
module.exports = { Decoration, DecorationSet, EditorView };
