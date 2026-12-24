"use strict";
const api = require("./tree.cjs"),
  processor = require("./processor.cjs"),
  parse = require("./parse.cjs");
function postcss(...plugins) {
  return new processor.Processor(
    plugins.length === 1 && Array.isArray(plugins[0]) ? plugins[0] : plugins,
  );
}
Object.assign(postcss, api, processor, {
  parse,
  postcss,
  default: postcss,
  root: (opts) => new api.Root(opts),
  rule: (opts) => new api.Rule(opts),
  atRule: (opts) => new api.AtRule(opts),
  decl: (opts) => new api.Declaration(opts),
  comment: (opts) => new api.Comment(opts),
  stringify(node, emit) {
    emit(node.toString(), node);
  },
});
module.exports = postcss;
