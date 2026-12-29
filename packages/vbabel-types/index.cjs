"use strict";
const { constants, bindings, syntax } = require("./schema.json");
const api = (module.exports = Object.assign({}, constants));
const visitors = (api.VISITOR_KEYS = {}),
  builders = (api.BUILDER_KEYS = {}),
  fields = (api.NODE_FIELDS = {}),
  aliases = (api.ALIAS_KEYS = {}),
  groups = (api.FLIPPED_ALIAS_KEYS = {});
api.BLOCK_SCOPED_SYMBOL = Symbol("var used to be block scoped");
api.NOT_LOCAL_BINDING = Symbol("should not be considered a local binding");
api.NODE_PARENT_VALIDATIONS = {};
const own = Object.hasOwn;
for (const [name, [visit, build, categories]] of Object.entries(syntax)) {
  visitors[name] = visit;
  builders[name] = build;
  aliases[name] = categories;
  for (const category of categories) (groups[category] ??= []).push(name);
}
for (const [old, current] of Object.entries(api.DEPRECATED_ALIASES))
  groups[old] = groups[current];
for (const [alias, names] of Object.entries(groups))
  api[alias.toUpperCase() + "_TYPES"] = names;
// Resolve aliases once. Scope analysis calls the predicates for every node.
const category = Object.create(null);
for (const [key, members] of Object.entries(groups))
  category[key] = new Set(members);
function isNode(value) {
  return !!value && typeof value.type === "string" && own(visitors, value.type);
}
function isType(actual, expected) {
  return actual === expected || (category[expected]?.has(actual) ?? false);
}
function isPlaceholderType(tag, expected) {
  return (
    tag === expected ||
    (own(api.PLACEHOLDERS_ALIAS, tag) &&
      api.PLACEHOLDERS_ALIAS[tag].includes(expected))
  );
}
function shallowEqual(value, criteria) {
  for (const k in criteria) if (value[k] !== criteria[k]) return false;
  return true;
}
function is(expected, node, options) {
  if (!node) return false;
  if (!isType(node.type, expected)) {
    return (
      !options &&
      node.type === "Placeholder" &&
      own(groups, expected) &&
      isPlaceholderType(node.expectedNode, expected)
    );
  }
  return options == null || shallowEqual(node, options);
}
function assertNode(node) {
  if (!isNode(node)) throw new TypeError("Expected a syntax node");
}
Object.assign(api, {
  is,
  isType,
  isPlaceholderType,
  shallowEqual,
  isNode,
  assertNode,
});
for (const name of api.TYPES) {
  const target = own(api.DEPRECATED_KEYS, name)
    ? api.DEPRECATED_KEYS[name]
    : name;
  const group = category[target];
  const check = group
    ? (node, opts) =>
        !!node &&
        (group.has(node.type)
          ? opts == null || shallowEqual(node, opts)
          : !opts &&
            node.type === "Placeholder" &&
            isPlaceholderType(node.expectedNode, target))
    : (node, opts) =>
        !!node &&
        node.type === target &&
        (opts == null || shallowEqual(node, opts));
  api["is" + name] = check;
  api["assert" + name] = (node, opts) => {
    if (!check(node, opts))
      throw new TypeError("Expected " + name + ", received " + node?.type);
  };
}
function invalid(node, key) {
  throw new TypeError("Invalid " + node.type + "." + key);
}
function condition(spec) {
  if (!spec || spec === "any") return null;
  if (typeof spec === "string")
    return spec === "array" ? Array.isArray : (x) => typeof x === spec;
  const [kind, ...args] = spec;
  switch (kind) {
    case "all": {
      if (args.length === 2 && args[0] === "array" && args[1][0] === "list")
        return condition(args[1]);
      const checks = args.map(condition).filter(Boolean);
      return (x) => checks.every((c) => c(x));
    }
    case "list": {
      const check = condition(args[0]);
      return (list) => Array.isArray(list) && (!check || list.every(check));
    }
    case "enum":
      return (x) => args.includes(x);
    case "either":
    case "node": {
      // Flatten unions for validators that run once per call argument.
      const accepted = new Set();
      for (const tag of args) {
        if (category[tag])
          for (const value of category[tag]) accepted.add(value);
        accepted.add(tag);
      }
      return (x) =>
        (kind === "either" && args.includes(x === null ? "null" : typeof x)) ||
        (x != null &&
          (accepted.has(x.type) ||
            (x.type === "Placeholder" && args.some((tag) => is(tag, x)))));
    }
    case "record": {
      const entries = Object.entries(args[0]).map(([k, [, opt, r]]) => [
        k,
        opt,
        condition(r),
      ]);
      return (x) =>
        x &&
        typeof x === "object" &&
        entries.every(([k, opt, test]) => (opt && x[k] == null) || test(x[k]));
    }
    default:
      throw Error("Unknown schema constraint");
  }
}
function context(node, key, value) {
  switch (node.type) {
    case "MemberExpression":
    case "OptionalMemberExpression":
      if (
        key === "property" &&
        !(node.computed
          ? api.isExpression(value)
          : api.isIdentifier(value) || api.isPrivateName(value))
      )
        invalid(node, key);
      break;
    case "ObjectMethod":
    case "ClassMethod":
    case "TSDeclareMethod":
    case "ClassProperty":
    case "ClassAccessorProperty":
    case "ObjectProperty":
      if (
        key === "key" &&
        !(node.computed
          ? api.isExpression(value)
          : [
              "Identifier",
              "PrivateName",
              "StringLiteral",
              "NumericLiteral",
              "BigIntLiteral",
              "DecimalLiteral",
            ].includes(value?.type))
      )
        invalid(node, key);
      break;
    case "TemplateLiteral":
    case "TSTemplateLiteralType":
      if (
        (key === "expressions" || key === "types") &&
        node.quasis.length !== value.length + 1
      )
        invalid(node, key);
      break;
    case "TemplateElement":
      if (key === "value") {
        const fail = () => invalid(node, key);
        const result =
          require("vbabel-helper-string-parser").readStringContents(
            "template",
            value.raw + "`",
            0,
            0,
            1,
            {
              unterminated: fail,
              strictNumericEscape: fail,
              invalidEscapeSequence: fail,
              invalidCodePoint: fail,
              numericSeparatorInEscapeSequence: fail,
              invalidDigit: fail,
            },
          );
        if (result.pos !== value.raw.length) fail();
        value.cooked = result.containsInvalid ? null : result.str;
      }
  }
}
function validate(node, key, value) {
  const info = fields[node?.type]?.[key];
  if (info?.validate && !(info.optional && value == null))
    info.validate(node, key, value);
}
api.validate = validate;
for (const [tag, [, params, , definitions]] of Object.entries(syntax)) {
  const info = (fields[tag] = {});
  const rest = [];
  for (const [key, [fallback, optional, spec]] of Object.entries(definitions)) {
    const check = condition(spec);
    const field = (info[key] = { default: fallback });
    if (optional) field.optional = true;
    if (check)
      field.validate = (node, k, value) => {
        if (!check(value)) invalid(node, k);
        context(node, k, value);
      };
    if (!optional && !params.includes(key)) rest.push(key);
  }
  // Small leaf factories keep a stable object shape. The schema validators
  // still guard each value, including calls through uppercase aliases.
  function leaf(key) {
    const check = info[key].validate;
    return (value) => {
      const node = { type: tag, [key]: value };
      check(node, key, value);
      return node;
    };
  }
  let make =
    params.length === 1 &&
    !rest.length &&
    info[params[0]].default === null &&
    !info[params[0]].optional &&
    info[params[0]].validate
      ? leaf(params[0])
      : function (...args) {
          const result = { type: tag };
          for (let i = 0; i < params.length; i++) {
            const k = params[i],
              fallback = info[k].default;
            result[k] =
              args[i] === undefined
                ? Array.isArray(fallback)
                  ? []
                  : fallback
                : args[i];
          }
          for (const k of rest) result[k] = info[k].default;
          for (const k of params) validate(result, k, result[k]);
          return result;
        };
  // These frequently constructed shapes can use literal properties. Keep
  // the same validators as the generic path, including placeholder rules.
  if (tag === "Identifier" || tag === "JSXIdentifier")
    make = (name) => {
      if (typeof name !== "string") invalid({ type: tag }, "name");
      return { type: tag, name };
    };
  if (tag === "StringLiteral")
    make = (value) => {
      if (typeof value !== "string") invalid({ type: tag }, "value");
      return { type: tag, value };
    };
  if (tag === "CallExpression")
    make = (callee, args) => {
      const node = { type: tag, callee, arguments: args };
      info.callee.validate(node, "callee", callee);
      info.arguments.validate(node, "arguments", args);
      return node;
    };
  if (tag === "ExpressionStatement")
    make = (expression) => {
      const node = { type: tag, expression };
      info.expression.validate(node, "expression", expression);
      return node;
    };
  const normal = tag[0].toLowerCase() + tag.slice(1);
  const spelling = tag.replace(/^JSX/, "jsx").replace(/^TS/, "ts");
  api[tag] = api[normal] = make;
  if (spelling !== tag) api[spelling] = make;
}
for (const [old, tag] of Object.entries(api.DEPRECATED_KEYS))
  api[old] = api[old[0].toLowerCase() + old.slice(1)] = api[tag];
require("./operations.cjs")(api, bindings);
