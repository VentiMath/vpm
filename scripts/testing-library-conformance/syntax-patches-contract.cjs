"use strict";
const { directory } = require("./caller.cjs");
const assert = require("node:assert/strict");
const tree = require("css-tree");
const { next } = require(directory("vcsstools-css-syntax-patches-for-csstree"));
const before = JSON.stringify(next);
const lexer = tree.fork(next).lexer;
for (const [key, value] of [
  ["display", "grid-lanes"],
  ["color", "rgb(from red r g b / alpha)"],
  ["width", "calc-size(auto, size)"],
  ["border-color", "stripes(red, blue)"],
]) {
  assert.ok(!tree.lexer.matchProperty(key, value).matched);
  assert.ok(lexer.matchProperty(key, value).matched);
}
assert.equal(JSON.stringify(next), before);
require("./css-grammar-caller.cjs")("current", "patch");
