"use strict";
const { declare } = require("vbabel-helper-plugin-utils");
const {
  FEATURES,
  createClassFeaturePlugin,
} = require("vbabel-helper-create-class-features-plugin");

function registerMethods(_options, parser) {
  const flag = "classPrivateMethods";
  if (
    !parser.plugins.some(
      (entry) => (Array.isArray(entry) ? entry[0] : entry) === flag,
    )
  )
    parser.plugins.push(flag);
}

Object.defineProperty(exports, "__esModule", { value: true });
exports.default = declare((api, { loose = false }) => {
  api.assertVersion(7);
  return createClassFeaturePlugin({
    name: "transform-private-methods",
    api,
    loose,
    feature: FEATURES.privateMethods,
    manipulateOptions: registerMethods,
  });
});
