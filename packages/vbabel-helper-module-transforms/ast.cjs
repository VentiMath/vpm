"use strict";
const { isIdentifierName } = require("vbabel-helper-validator-identifier");
const id = (name) => ({ type: "Identifier", name });
const str = (value) => ({ type: "StringLiteral", value });
const yes = () => ({ type: "BooleanLiteral", value: true });
const number = (value) => ({ type: "NumericLiteral", value });
const call = (callee, ...args) => ({
  type: "CallExpression",
  callee,
  arguments: args,
});
const expr = (expression) => ({ type: "ExpressionStatement", expression });
const arrow = (params, body) => ({
  type: "ArrowFunctionExpression",
  params,
  body,
  async: false,
});
const block = (...body) => ({ type: "BlockStatement", body, directives: [] });
const fn = (params, body) => ({
  type: "FunctionExpression",
  id: null,
  params,
  body,
  generator: false,
  async: false,
});
const prop = (name, value) => ({
  type: "ObjectProperty",
  key: id(name),
  value,
  computed: false,
  shorthand: false,
});
const object = (...properties) => ({ type: "ObjectExpression", properties });
const returned = (argument) => ({ type: "ReturnStatement", argument });
const zero = () => ({
  type: "UnaryExpression",
  operator: "void",
  argument: number(0),
  prefix: true,
});
const binary = (operator, left, right) => ({
  type: operator === "||" ? "LogicalExpression" : "BinaryExpression",
  operator,
  left,
  right,
});
function member(base, key) {
  const object = typeof base === "string" ? id(base) : base;
  const named = typeof key === "string" && isIdentifierName(key);
  return {
    type: "MemberExpression",
    object,
    computed: !named,
    property: named ? id(key) : typeof key === "string" ? str(key) : key,
  };
}
function expose(target, key, value, constant = false) {
  // A getter reads the binding at access time. No rewriting of local writes,
  // destructuring assignments or loop updates is needed.
  const descriptor = constant
    ? object(
        prop("enumerable", yes()),
        prop("writable", yes()),
        prop("configurable", yes()),
        prop("value", value),
      )
    : object(
        prop("enumerable", yes()),
        prop("get", fn([], block(returned(value)))),
      );
  return expr(
    call(member("Object", "defineProperty"), id(target), key, descriptor),
  );
}
function marker(target, enumerable) {
  if (enumerable)
    return expr({
      type: "AssignmentExpression",
      operator: "=",
      left: member(target, "__esModule"),
      right: yes(),
    });
  return expr(
    call(
      member("Object", "defineProperty"),
      id(target),
      str("__esModule"),
      object(prop("value", yes())),
    ),
  );
}
module.exports = {
  id,
  str,
  number,
  call,
  expr,
  arrow,
  block,
  fn,
  returned,
  zero,
  binary,
  member,
  expose,
  marker,
};
