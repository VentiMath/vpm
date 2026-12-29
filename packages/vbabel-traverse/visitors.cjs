"use strict";
const t = require("vbabel-types");

// Public tree fields changed for generic arguments and signatures in Babel 8.
// Retain a single order for indexing bindings, dispatch and inexpensive walks.
const keys = { ...t.VISITOR_KEYS };
function fields(types, names) {
  for (const type of types.split(" "))
    keys[type] = names ? names.split(" ") : [];
}
fields(
  "CallExpression OptionalCallExpression NewExpression",
  "callee typeArguments arguments",
);
fields(
  "ClassExpression ClassDeclaration",
  "decorators id typeParameters superClass superTypeArguments mixins implements body",
);
fields("ExportAllDeclaration", "source attributes");
fields("ExportNamedDeclaration", "declaration specifiers source attributes");
fields("ImportDeclaration", "specifiers source attributes");
fields("ImportNamespaceSpecifier", "exportsFilter local");
fields("ExportNamespaceSpecifier", "exportsFilter exported");
fields("TaggedTemplateExpression", "tag typeArguments quasi");
fields("JSXOpeningElement", "name typeArguments attributes");
fields("TSParameterProperty", "decorators parameter");
fields(
  "TSDeclareMethod TSMethodSignature",
  "key typeParameters params returnType",
);
fields(
  "TSCallSignatureDeclaration TSConstructSignatureDeclaration TSFunctionType TSConstructorType",
  "typeParameters params returnType",
);
fields("TSTypeReference", "typeName typeArguments");
fields("TSTypeQuery", "exprName typeArguments");
fields("TSMappedType", "key constraint nameType typeAnnotation");
fields(
  "TSClassImplements TSInterfaceHeritage TSInstantiationExpression",
  "expression typeArguments",
);
fields("TSEnumDeclaration", "id body");
fields("TSImportType", "source options qualifier typeArguments");
fields("TSTypeParameter", "name constraint default");

const virtual = {
  ReferencedIdentifier: ["Identifier", "JSXIdentifier"],
  BindingIdentifier: ["Identifier"],
  Referenced: Object.keys(keys),
  Scope: [...t.FLIPPED_ALIAS_KEYS.Scopable, ...t.FLIPPED_ALIAS_KEYS.Pattern],
  BlockScoped: [
    "VariableDeclaration",
    "FunctionDeclaration",
    "ClassDeclaration",
  ],
  Var: ["VariableDeclaration"],
  ForAwaitStatement: ["ForOfStatement"],
  Pure: Object.keys(keys),
  User: Object.keys(keys),
  Generated: Object.keys(keys),
  ReferencedMemberExpression: ["MemberExpression"],
  RestProperty: ["RestElement"],
  SpreadProperty: ["SpreadElement"],
};
const controls = new Set([
  "noScope",
  "denylist",
  "shouldSkip",
  "skipKeys",
  "_exploded",
  "_verified",
]);
const many = (value) => (Array.isArray(value) ? value : [value]);
function append(out, key, phase, fn) {
  const slot = key ? (out[key] ??= {}) : out;
  (slot[phase] ??= []).push(fn);
}
function compile(spec) {
  if (!spec || typeof spec !== "object")
    throw new TypeError("Expected a visitor object");
  const out = Object.create(null);
  for (const [group, entry] of Object.entries(spec)) {
    if (controls.has(group)) {
      out[group] = entry;
      continue;
    }
    const root = group === "enter" || group === "exit";
    const phases = root
      ? { [group]: entry }
      : typeof entry === "function"
        ? { enter: entry }
        : entry;
    for (const name of root ? [""] : group.split("|")) {
      const predicate = Object.hasOwn(virtual, name) ? "is" + name : null;
      const types = predicate
        ? virtual[name]
        : Object.hasOwn(t.FLIPPED_ALIAS_KEYS, name)
          ? t.FLIPPED_ALIAS_KEYS[name]
          : !name || Object.hasOwn(keys, name)
            ? [name]
            : null;
      if (!types) throw new TypeError("Unknown visitor type " + name);
      for (const [phase, handlers] of Object.entries(phases)) {
        if (phase !== "enter" && phase !== "exit")
          throw new TypeError("Invalid visitor phase " + phase);
        for (const fn of many(handlers)) {
          if (typeof fn !== "function")
            throw new TypeError("Expected a visitor function for " + group);
          const cb = predicate
            ? function (path, state) {
                if (path[predicate]()) return fn.call(this, path, state);
              }
            : fn;
          for (const type of types) append(out, type, phase, cb);
        }
      }
    }
  }
  out._exploded = true;
  out._verified = true;
  return out;
}
function explode(spec) {
  if (spec._exploded) return spec;
  const result = compile(spec);
  for (const key of Object.keys(spec)) delete spec[key];
  return Object.assign(spec, result);
}
function merge(list, states = [], wrap) {
  const out = Object.create(null);
  list.forEach((visitor, index) => {
    const state = states[index];
    for (const [type, entry] of Object.entries(explode(visitor))) {
      if (controls.has(type)) continue;
      const root = type === "enter" || type === "exit";
      for (const [phase, callbacks] of Object.entries(
        root ? { [type]: entry } : entry,
      )) {
        for (const fn of callbacks) {
          let handler =
            state === undefined ? fn : (path) => fn.call(state, path, state);
          if (wrap) handler = wrap(state?.key, phase, handler);
          append(out, root ? "" : type, phase, handler);
        }
      }
    }
  });
  out._exploded = out._verified = true;
  return out;
}
function environmentVisitor(spec) {
  // Computed keys and decorators are evaluated in the enclosing environment.
  function boundary(p) {
    if (p.isArrowFunctionExpression() || p.isObjectProperty()) return;
    p.skip();
    if (p.node.computed) p.requeue(p.get("key"));
    if (p.node.decorators) for (const d of p.get("decorators")) p.requeue(d);
  }
  return merge([
    { "Function|ClassProperty|ClassPrivateProperty|StaticBlock": boundary },
    spec,
  ]);
}
module.exports = {
  keys,
  visitors: {
    explode,
    merge,
    environmentVisitor,
    verify(spec) {
      compile(spec);
    },
    isExplodedVisitor: (spec) => !!spec?._exploded,
  },
};
