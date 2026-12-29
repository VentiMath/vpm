"use strict";
const build = require("./build.cjs");
const { adapter, serialize } = require("./tree.cjs");
exports.parse = (html, options) => build(html, options);
exports.parseFragment = (first, second, third) =>
  typeof first === "string"
    ? build(first, second, true)
    : build(second, third, true, first);
exports.serialize = (node, options) => serialize(node, options);
exports.serializeOuter = (node, options) => serialize(node, options, true);
exports.defaultTreeAdapter = adapter;
