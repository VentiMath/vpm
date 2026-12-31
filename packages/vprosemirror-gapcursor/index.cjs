"use strict";
const init = require("./gapcursor.cjs");
const { GapCursor, gapCursor } = init(
  require("@tiptap/pm/state"),
  require("@tiptap/pm/model"),
  require("@tiptap/pm/view"),
);
exports.GapCursor = GapCursor;
exports.gapCursor = gapCursor;
