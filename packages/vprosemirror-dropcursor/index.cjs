"use strict";
exports.dropCursor = require("./dropcursor.cjs")(
  require("@tiptap/pm/state").Plugin,
  require("@tiptap/pm/transform").dropPoint,
);
