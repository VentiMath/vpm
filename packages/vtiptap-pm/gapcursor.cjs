"use strict";
// Bind once so both entry formats register the same selection class.
module.exports = require("vprosemirror-gapcursor/bind")(
  require("./state.cjs"),
  require("./model.cjs"),
  require("./view.cjs"),
);
