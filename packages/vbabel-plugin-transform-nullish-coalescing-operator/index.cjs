"use strict";
const { declare } = require("vbabel-helper-plugin-utils");

function select(t, path, looseNull) {
  const { scope, node } = path;
  if (node.operator !== "??") return;
  // Rewrite a left-associated series into lazy choices. Each successful
  // branch returns immediately, so all complex reads can share one slot.
  const rest = [];
  let current = node;
  while (
    current.left.type === "LogicalExpression" &&
    current.left.operator === "??" &&
    !current.left.leadingComments &&
    !current.left.trailingComments &&
    !current.left.innerComments
  ) {
    rest.push(current.right);
    current = current.left;
  }
  let slot;
  const inline = scope.path.isPattern() || scope.path.isClass();
  function choice(left, right) {
    let testValue = left;
    let value = left;
    // Babel also knows names such as Map that can be accessor-backed
    // globals. Only an actual lexical binding is safe to read repeatedly.
    const binding = left.type === "Identifier" && scope.getBinding(left.name);
    if (
      left.type !== "ThisExpression" &&
      (!binding || binding.kind === "module")
    ) {
      if (!slot) {
        slot = scope.generateUidIdentifierBasedOnNode(left);
        if (!inline) scope.push({ id: slot });
      }
      value = t.identifier(slot.name);
      testValue = t.assignmentExpression("=", t.identifier(slot.name), left);
    }
    const present = t.binaryExpression(
      looseNull ? "!=" : "!==",
      testValue,
      t.nullLiteral(),
    );
    const check = looseNull
      ? present
      : t.logicalExpression(
          "&&",
          present,
          t.binaryExpression(
            "!==",
            t.cloneNode(value),
            t.unaryExpression("void", t.numericLiteral(0)),
          ),
        );
    return t.conditionalExpression(check, t.cloneNode(value), right);
  }
  let result;
  if (rest.length === 0) result = choice(current.left, current.right);
  else {
    // rest starts with the last fallback. Construct tests from right to left.
    result = rest[0];
    for (let i = 1; i < rest.length; i++) result = choice(rest[i], result);
    result = choice(current.left, choice(current.right, result));
  }
  if (inline && slot)
    result = t.callExpression(t.arrowFunctionExpression([slot], result), []);
  path.replaceWith(result);
}

Object.defineProperty(exports, "__esModule", { value: true });
exports.default = declare((api, { loose = false }) => {
  api.assertVersion("^7.0.0-0 || ^8.0.0-0 || >8.0.0-alpha <8.0.0-beta");
  const looseNull = api.assumption("noDocumentAll") ?? loose;
  return {
    name: "transform-nullish-coalescing-operator",
    manipulateOptions(_, parser) {
      if (
        !parser.plugins.some(
          (p) =>
            (typeof p === "string" ? p : p[0]) === "nullishCoalescingOperator",
        )
      )
        parser.plugins.push("nullishCoalescingOperator");
    },
    visitor: {
      LogicalExpression(path) {
        select(api.types, path, looseNull);
      },
    },
  };
});
