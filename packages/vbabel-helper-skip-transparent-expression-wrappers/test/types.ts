import api = require("vbabel-helper-skip-transparent-expression-wrappers");
const n = {
  type: "TSAsExpression",
  expression: { type: "Identifier", name: "ok" },
} as const;
const word: "ok" = api.skipTransparentExprWrapperNodes(n).name;
const missing: undefined = api.skipTransparentExprWrapperNodes(undefined);
function unwrap(a: api.ExpressionNode | null) {
  if (api.isTransparentExprWrapper(a)) return a.expression;
  return a;
}
// @ts-expect-error paths need child lookup
api.skipTransparentExprWrappers({ node: n });
