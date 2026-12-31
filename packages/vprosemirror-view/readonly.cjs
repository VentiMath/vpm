"use strict";
const ReadOnlyRenderer = require("./renderer.cjs")(
  require("vprosemirror-model").DOMSerializer,
);
module.exports = { ReadOnlyRenderer };
