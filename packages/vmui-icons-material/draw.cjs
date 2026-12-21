"use strict";
const { createElement } = require("react");
const { createSvgIcon } = require("vmui-material/utils/createSvgIcon");

// Construct the static child once. Even-odd contours leave the counters
// transparent on light, dark and custom theme surfaces.
module.exports = function draw(name, d) {
  const path = createElement("path", { d, fillRule: "evenodd" });
  return { __esModule: true, default: createSvgIcon(path, name) };
};
