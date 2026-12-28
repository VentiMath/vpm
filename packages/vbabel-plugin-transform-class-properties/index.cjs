"use strict";
const { declare } = require("vbabel-helper-plugin-utils");
const {
  createClassFeaturePlugin,
  FEATURES,
} = require("vbabel-helper-create-class-features-plugin");

function enableSyntax(_, parser) {
  const entries = parser.plugins;
  let publicFields = false,
    privateFields = false;
  for (const item of entries) {
    const name = Array.isArray(item) ? item[0] : item;
    if (name === "classProperties") publicFields = true;
    if (name === "classPrivateProperties") privateFields = true;
    if (publicFields && privateFields) return;
  }
  if (!publicFields) entries.push("classProperties");
  if (!privateFields) entries.push("classPrivateProperties");
}

Object.defineProperty(exports, "__esModule", { value: true });
exports.default = declare((api, options) => {
  api.assertVersion(7);
  return createClassFeaturePlugin({
    api,
    name: "transform-class-properties",
    feature: FEATURES.fields,
    loose: options.loose ?? false,
    manipulateOptions: enableSyntax,
  });
});
