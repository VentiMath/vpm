"use strict";
const { injectInitialization } = require("./initialize.cjs");
const { transform } = require("./fields.cjs");
const { buildCheckInRHS } = require("./private.cjs");
const FEATURES = Object.freeze({
  fields: 2,
  privateMethods: 4,
  decorators: 8,
  privateIn: 16,
  staticBlocks: 32,
});
const maskKey = "@babel/plugin-class-features/featuresKey";
const looseKey = "@babel/plugin-class-features/looseKey";
const visited = new WeakMap();
function enableFeature(file, feature, loose) {
  const active = file.get(maskKey) || 0;
  const modes = file.get(looseKey) || 0;
  const group = FEATURES.fields | FEATURES.privateMethods | FEATURES.privateIn;
  if (feature & group && active & group && !!(modes & group) !== !!loose)
    throw new Error(
      "Use the same loose mode for class properties, private methods and private-in",
    );
  file.set(maskKey, active | feature);
  file.set(looseKey, loose ? modes | feature : modes & ~feature);
}
function createClassFeaturePlugin(options) {
  const { api, feature, loose = false, name, manipulateOptions } = options;
  if (![FEATURES.fields, FEATURES.privateMethods].includes(feature))
    throw new TypeError("Expected the class fields or private methods feature");
  const assumption = (key) => api.assumption?.(key);
  const config = {
    loose: !!loose,
    setPublic: assumption("setPublicClassFields") ?? !!loose,
    propertyKeys: assumption("privateFieldsAsProperties") ?? !!loose,
    constantSuper: assumption("constantSuper") ?? !!loose,
    noDocumentAll: assumption("noDocumentAll") ?? false,
  };
  if (assumption("privateFieldsAsSymbols"))
    throw new Error("Symbol-backed private fields are unsupported");
  return {
    name,
    manipulateOptions,
    pre(file) {
      enableFeature(file, feature, config.loose);
    },
    visitor: {
      Class(path, state) {
        const file = state.file;
        let seen = visited.get(file);
        if (!seen) visited.set(file, (seen = new WeakSet()));
        if (seen.has(path.node)) return;
        seen.add(path.node);
        const mask = file.get(maskKey);
        transform(
          path,
          file,
          api.types,
          config,
          !!(mask & FEATURES.fields),
          !!(mask & FEATURES.privateMethods),
        );
      },
    },
  };
}
exports.FEATURES = FEATURES;
exports.createClassFeaturePlugin = createClassFeaturePlugin;
exports.enableFeature = enableFeature;
exports.injectInitialization = injectInitialization;
exports.buildCheckInRHS = buildCheckInRHS;
