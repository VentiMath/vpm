"use strict";

function isTransparentExprWrapper(node) {
  switch (node?.type) {
    case "ParenthesizedExpression":
    case "TypeCastExpression":
    case "TSAsExpression":
    case "TSSatisfiesExpression":
    case "TSNonNullExpression":
    case "TSTypeAssertion":
      return true;
    default:
      return false;
  }
}

function descend(current, path) {
  let node = path ? current.node : current;
  // Check against one ancestor at a time, doubling the interval after each
  // checkpoint. This detects cycles without a depth cap or a visited set.
  let ancestor = node,
    span = 1,
    remaining = 1;
  while (isTransparentExprWrapper(node)) {
    current = path ? current.get("expression") : node.expression;
    node = path ? current.node : current;
    if (node === ancestor) throw new TypeError("Cyclic expression wrapper");
    if (--remaining === 0) {
      ancestor = node;
      remaining = span *= 2;
    }
  }
  return current;
}

exports.isTransparentExprWrapper = isTransparentExprWrapper;
exports.skipTransparentExprWrapperNodes =
  function skipTransparentExprWrapperNodes(node) {
    return descend(node, false);
  };
exports.skipTransparentExprWrappers = function skipTransparentExprWrappers(
  path,
) {
  return descend(path, true);
};
