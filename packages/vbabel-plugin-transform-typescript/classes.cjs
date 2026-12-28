"use strict";
const {
  injectInitialization,
} = require("vbabel-helper-create-class-features-plugin");

function lowerParameters(owner, ctor, t) {
  const assignments = [];
  for (const p of ctor.get("params")) {
    if (!p.isTSParameterProperty()) continue;
    const value = p.node.parameter;
    const id = t.isAssignmentPattern(value) ? value.left : value;
    if (!t.isIdentifier(id))
      throw p.buildCodeFrameError(
        "A parameter property requires an identifier",
      );
    if (p.node.decorators?.length)
      throw p.buildCodeFrameError(
        "Decorated parameter properties are unsupported",
      );
    p.replaceWith(value);
    // The original TypeScript wrapper did not introduce a Babel binding.
    // A later field pass must see the parameter to avoid lexical capture.
    ctor.scope.registerBinding(
      "param",
      t.isAssignmentPattern(value) ? p.get("left") : p,
    );
    const target = t.memberExpression(t.thisExpression(), t.cloneNode(id));
    assignments.push(
      t.expressionStatement(
        t.assignmentExpression("=", target, t.cloneNode(id)),
      ),
    );
  }
  if (!assignments.length) return;
  if (owner.node.superClass) {
    // Parameter properties read the constructor parameters, even when the
    // selected super() site has a local or arrow parameter of the same name.
    const params = assignments.map((stmt) => stmt.expression.right.name);
    ctor.traverse({
      Class(p) {
        p.skip();
      },
      Function(p) {
        if (!p.isArrowFunctionExpression()) p.skip();
      },
      Super(p) {
        if (p.key !== "callee" || !p.parentPath.isCallExpression()) return;
        for (
          let scope = p.scope;
          scope && scope !== ctor.scope;
          scope = scope.parent
        ) {
          for (const name of params)
            if (scope.hasOwnBinding(name)) scope.rename(name);
        }
      },
    });
  }
  injectInitialization(owner, ctor, assignments);
}

function prepareClass(path, t, options) {
  if (path.node.declare) {
    path.remove();
    return;
  }
  const node = path.node;
  node.abstract =
    node.implements =
    node.superTypeParameters =
    node.typeParameters =
      null;
  for (const element of path.get("body.body")) {
    const n = element.node;
    if (n.declare && !options.allowDeclareFields)
      throw element.buildCodeFrameError(
        "Use allowDeclareFields for declared class fields",
      );
    if (
      n.declare ||
      n.abstract ||
      element.isTSDeclareMethod() ||
      element.isTSIndexSignature()
    ) {
      element.remove();
      continue;
    }
    if (
      element.isClassProperty() &&
      !options.allowDeclareFields &&
      !n.value &&
      !n.decorators?.length
    ) {
      element.remove();
      continue;
    }
    if (element.isClassMethod({ kind: "constructor" }))
      lowerParameters(path, element, t);
    if (n.type === "StaticBlock") continue;
    n.accessibility =
      n.override =
      n.readonly =
      n.optional =
      n.definite =
      n.typeAnnotation =
        null;
  }
}
module.exports = { prepareClass };
