"use strict";
const { createHash } = require("node:crypto");
const primitive = new Set(
  "State Effect Context Reducer Callback Memo Ref ImperativeHandle LayoutEffect DebugValue DeferredValue Transition Id SyncExternalStore InsertionEffect Optimistic FormState ActionState FormStatus"
    .split(" ")
    .map((n) => "use" + n),
);

function hook(call, source) {
  const fn = call.node.callee;
  const method = fn.type === "MemberExpression" && !fn.computed;
  const id = method ? fn.property : fn;
  if (id.type !== "Identifier" || !/^use[A-Z]/.test(id.name)) return;
  const name = id.name;
  const token = (node) => source.slice(node.start, node.end);
  const parent = call.parentPath;
  let slot = parent.isVariableDeclarator() ? token(parent.node.id) : "";
  const seed =
    call.node.arguments[
      name === "useState" ? 0 : name === "useReducer" ? 1 : -1
    ];
  if (seed) slot += "(" + token(seed) + ")";
  return {
    key: name + "{" + slot + "}",
    dependency: primitive.has(name) ? null : fn,
  };
}

// Custom hook references are evaluated by React later. Only close over a
// binding visible at the function definition, never a render-local value.
function signature(t, fn, calls, reset, full) {
  let key = calls.map((c) => c.key).join("\n");
  if (!full) key = createHash("sha1").update(key).digest("base64");
  const custom = [];
  for (const { dependency: dep } of calls) {
    if (!dep) continue;
    const ref = t.isIdentifier(dep) ? dep : dep.object;
    if (t.isIdentifier(ref) && fn.scope.parent.getBinding(ref.name))
      custom.push(dep);
    else reset = true;
  }
  return (value) => {
    const args = [value, t.stringLiteral(key)];
    if (reset || custom.length) args.push(t.booleanLiteral(reset));
    if (custom.length)
      args.push(
        t.arrowFunctionExpression(
          [],
          t.arrayExpression(custom.map((n) => t.cloneNode(n))),
        ),
      );
    return args;
  };
}
module.exports = { hook, signature };
