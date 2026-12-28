"use strict";

function checkNode(node) {
  if (!node || typeof node.type !== "string" || !node.type)
    throw new TypeError("Expected a Babel expression node");
}

// Optional chaining guards the function value. Once it is present, the
// method call itself is mandatory, so the outer optional flag stays false.
function optimiseCallExpression(target, receiver, args, optional) {
  checkNode(target);
  checkNode(receiver);
  if (!Array.isArray(args)) throw new TypeError("Expected an argument list");
  const only = args.length === 1 && args[0];
  const forward =
    only?.type === "SpreadElement" &&
    only.argument?.type === "Identifier" &&
    only.argument.name === "arguments";
  const values = [receiver];
  if (forward) values.push(only.argument);
  else
    for (let i = 0; i < args.length; i++) {
      checkNode(args[i]);
      values.push(args[i]);
    }
  const callee = {
    type: optional ? "OptionalMemberExpression" : "MemberExpression",
    object: target,
    computed: false,
    property: { type: "Identifier", name: forward ? "apply" : "call" },
    optional: optional ? true : null,
  };
  return optional
    ? {
        type: "OptionalCallExpression",
        callee,
        arguments: values,
        optional: false,
      }
    : { type: "CallExpression", callee, arguments: values };
}
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = optimiseCallExpression;
