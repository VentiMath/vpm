"use strict";
const { environmentVisitor } = require("vbabel-helper-replace-supers");
const id = (name) => ({ type: "Identifier", name });
function createConstructor(path, derived, references) {
  const body = [],
    params = [];
  if (derived) {
    const rest = references?.has("args")
      ? path.scope.generateUid("args")
      : "args";
    params.push({ type: "RestElement", argument: id(rest) });
    body.push({
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: { type: "Super" },
        arguments: [{ type: "SpreadElement", argument: id(rest) }],
      },
    });
  }
  const method = {
    type: "ClassMethod",
    kind: "constructor",
    key: id("constructor"),
    computed: false,
    static: false,
    async: false,
    generator: false,
    params,
    body: { type: "BlockStatement", directives: [], body },
  };
  return path.get("body").unshiftContainer("body", method)[0];
}

// An initializer belongs to the class's lexical scope. If a constructor
// parameter or local would capture it, rename that binding before the move.
function protect(reference, ctor) {
  const name = reference.node.name;
  if (!ctor.scope.hasOwnBinding(name)) return;
  if (reference.scope.getBinding(name) === ctor.scope.getBinding(name)) return;
  ctor.scope.rename(name);
}
function injectInitialization(
  path,
  ctor,
  nodes,
  rename,
  last = false,
  references,
) {
  if (!nodes.length) return;
  const derived = !!path.node.superClass;
  if (!ctor) ctor = createConstructor(path, derived, references);
  else if (rename)
    rename({
      ReferencedIdentifier(p) {
        protect(p, ctor);
      },
    });
  function renameCaptured(scope) {
    if (references)
      for (const name of references)
        if (scope.hasOwnBinding(name)) scope.rename(name);
  }
  renameCaptured(ctor.scope);
  if (!derived) {
    ctor.get("body").unshiftContainer("body", nodes);
    return;
  }
  const sites = [];
  ctor.traverse({
    ...environmentVisitor,
    Super(p) {
      if (p.key !== "callee" || !p.parentPath.isCallExpression()) return;
      // An initializer inserted here must also get past local bindings
      // inside the selected branch or arrow surrounding this super call.
      for (let s = p.scope; s && s !== ctor.scope; s = s.parent)
        renameCaptured(s);
      sites.push(p.parentPath);
    },
  });
  // Work inside out. In expression position the result of super() is the
  // initialized receiver, even when the final initializer is an assignment.
  for (let i = sites.length - 1; i >= 0; i--) {
    const site = sites[i];
    const batch = i ? structuredClone(nodes) : nodes;
    if (site.parentPath.isExpressionStatement()) {
      site.parentPath.insertAfter(batch);
    } else {
      const effects = batch.map((n) =>
        n.type === "ExpressionStatement" ? n.expression : n,
      );
      if (
        !site.parentPath.isSequenceExpression() ||
        site.key === site.parent.expressions.length - 1
      )
        effects.push({ type: "ThisExpression" });
      site.replaceWith({
        type: "SequenceExpression",
        expressions: [site.node, ...effects],
      });
    }
  }
}
module.exports = { injectInitialization };
