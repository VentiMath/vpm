"use strict";
const syntax = require("./syntax.cjs");
const { Lexer } = require("./grammar.cjs");
function build(lexer) {
  return {
    ...syntax,
    lexer,
    fork: (config) => build(new Lexer(lexer, config)),
  };
}
module.exports = build(new Lexer());
