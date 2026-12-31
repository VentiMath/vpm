"use strict";
exports.dropCursor = require("vprosemirror-dropcursor/bind")(
  require("./state.cjs").Plugin,
  require("./transform.cjs").dropPoint,
);
