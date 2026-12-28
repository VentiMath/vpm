import api = require("vbabel-helper-optimise-call-expression");
const fn = { type: "Identifier", name: "fn" } as const;
const result = api.default(fn, fn, [], false);
const type: "CallExpression" = result.type;
const prop: "call" | "apply" = result.callee.property.name;
declare const optional: boolean;
const kind: "OptionalCallExpression" | "CallExpression" = api.default(
  fn,
  fn,
  [],
  optional,
).type;
// @ts-expect-error receiver is a node
api.default(fn, null, []);
api.default(fn, fn, [
  { type: "NumericLiteral", value: 1 },
  { type: "SpreadElement", argument: fn },
]);
