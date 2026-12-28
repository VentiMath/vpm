"use strict";
const { declare } = require("vbabel-helper-plugin-utils");
const {
  isTransparentExprWrapper,
  skipTransparentExprWrapperNodes: unwrap,
} = require("vbabel-helper-skip-transparent-expression-wrappers");

// Stop at ordinary accesses. In (row?.team).name the last lookup must
// still throw when row is absent. Babel marks links inside the chain.
function chain(root) {
  const links = [];
  let next = root;
  while (
    next.type === "OptionalCallExpression" ||
    next.type === "OptionalMemberExpression"
  ) {
    const call = next.type === "OptionalCallExpression";
    links.push(next);
    next = unwrap(call ? next.callee : next.object);
  }
  return links;
}

function stable(scope, node) {
  if (node.type === "ThisExpression") return true;
  if (node.type !== "Identifier") return false;
  const binding = scope.getBinding(node.name);
  return binding?.constant === true && binding.kind !== "module";
}

function intrinsicCall(t) {
  return t.memberExpression(
    t.functionExpression(null, [], t.blockStatement([])),
    t.identifier("call"),
  );
}

function lower(t, path, looseNull) {
  const { scope, node: root } = path;
  const links = chain(root);
  let boundary = path;
  while (isTransparentExprWrapper(boundary.parent))
    boundary = boundary.parentPath;
  const parent = boundary.parent;
  const deleting =
    parent.type === "UnaryExpression" && parent.operator === "delete";
  const invoke =
    (parent.type === "CallExpression" && boundary.key === "callee") ||
    (parent.type === "TaggedTemplateExpression" && boundary.key === "tag");
  // Bind temporaries to each evaluation of parameter defaults and class
  // initializers. They cannot share storage with the surrounding function.
  const locals = scope.path.isPattern() || scope.path.isClass() ? [] : null;
  function reserve(source) {
    const id = scope.generateUidIdentifierBasedOnNode(source);
    if (locals) locals.push(id);
    else scope.push({ id });
    return id;
  }
  const ref = (id) => t.identifier(id.name);
  const missing = () => t.unaryExpression("void", t.numericLiteral(0));
  let scratch, stop;
  function read(value, slot) {
    const test = t.binaryExpression(
      looseNull ? "==" : "===",
      value,
      t.nullLiteral(),
    );
    const check = looseNull
      ? test
      : t.logicalExpression(
          "||",
          test,
          t.binaryExpression("===", slot, missing()),
        );
    stop = stop ? t.logicalExpression("||", stop, check) : check;
  }
  function receiver(member) {
    const object = member.object;
    const base = unwrap(object);
    if (base.type === "Super") return t.thisExpression();
    if (
      stable(scope, base) ||
      (scratch && base.type === "Identifier" && base.name === scratch.name)
    )
      return t.cloneNode(base);
    const id = reserve(object);
    member.object = t.assignmentExpression("=", ref(id), object);
    return ref(id);
  }
  for (let i = links.length - 1; i >= 0; i--) {
    const link = links[i];
    const call = link.type === "OptionalCallExpression";
    const guarded = link.optional;
    link.type = call ? "CallExpression" : "MemberExpression";
    delete link.optional;
    if (!guarded) continue;
    const key = call ? "callee" : "object";
    const source = link[key];
    const base = unwrap(source);
    const context =
      call && base.type === "MemberExpression" ? receiver(base) : null;
    if (stable(scope, base)) {
      read(t.cloneNode(base), t.cloneNode(base));
    } else {
      // A method and its receiver must both survive the getter. Reuse the
      // previous scratch slot only when there is no receiver to retain.
      if (context || !scratch) scratch = reserve(source);
      read(t.assignmentExpression("=", ref(scratch), source), ref(scratch));
      link[key] = ref(scratch);
    }
    if (context) {
      const method = link.callee;
      // Do not dispatch through method.call, which can be user-defined.
      if (scope.getBinding("Reflect")) {
        link.callee = t.memberExpression(
          intrinsicCall(t),
          t.identifier("call"),
        );
        link.arguments.unshift(method, context);
      } else {
        link.callee = t.memberExpression(
          t.identifier("Reflect"),
          t.identifier("apply"),
        );
        link.arguments = [method, context, t.arrayExpression(link.arguments)];
      }
    } else if (call && base.type === "Identifier" && base.name === "eval") {
      link.callee = t.sequenceExpression([t.numericLiteral(0), link.callee]);
    }
  }
  if (!stop) return;
  const target = deleting ? boundary.parentPath : path;
  const context =
    invoke && root.type === "MemberExpression" ? receiver(root) : null;
  let result = deleting
    ? t.logicalExpression("||", stop, target.node)
    : t.conditionalExpression(stop, missing(), root);
  if (context) {
    // The outer call or tag is unconditional. Its arguments must run even
    // if the chain yields undefined or the selected method is not callable.
    result = t.callExpression(
      t.memberExpression(intrinsicCall(t), t.identifier("bind")),
      [result, context],
    );
  }
  if (locals?.length)
    result = t.callExpression(t.arrowFunctionExpression(locals, result), []);
  target.replaceWith(result);
}

Object.defineProperty(exports, "__esModule", { value: true });
exports.default = declare((api, { loose = false }) => {
  api.assertVersion("^7.0.0-0 || ^8.0.0-0 || >8.0.0-alpha <8.0.0-beta");
  const looseNull = api.assumption("noDocumentAll") ?? loose;
  return {
    name: "transform-optional-chaining",
    manipulateOptions(_, parser) {
      if (
        !parser.plugins.some(
          (p) => (typeof p === "string" ? p : p[0]) === "optionalChaining",
        )
      )
        parser.plugins.push("optionalChaining");
    },
    visitor: {
      "OptionalCallExpression|OptionalMemberExpression"(path) {
        lower(api.types, path, looseNull);
      },
    },
  };
});
