"use strict";
// A compact set of syntax families. The order is also the dispatch order for
// a visitor that implements more than one matching method.
const parents = new Map();
function family(tags, bases = "") {
  const order = bases ? bases.split(" ") : [];
  for (const tag of tags.split(" ")) parents.set(tag, order);
}
family("Printable");
family("Node Comment", "Printable");
family("Line Block CommentLine CommentBlock", "Comment Printable");
const node = "Node Printable",
  expr = "Expression " + node,
  stmt = "Statement " + node,
  decl = "Declaration " + stmt;
family(
  "Statement Expression Function Pattern ChainElement Specifier TSType TSHasOptionalTypeAnnotation TSHasOptionalTypeParameters TSHasOptionalTypeParameterInstantiation",
  node,
);
family(
  "File Program InterpreterDirective Directive Property ObjectProperty SpreadElement SpreadProperty RestProperty VariableDeclarator CatchClause SwitchCase ClassBody Decorator MethodDefinition ClassProperty ClassPrivateProperty ClassAccessorProperty StaticBlock PrivateName TemplateElement ImportAttribute MetaProperty JSXOpeningElement JSXClosingElement JSXOpeningFragment JSXClosingFragment JSXAttribute JSXSpreadAttribute JSXSpreadChild JSXMemberExpression JSXNamespacedName JSXEmptyExpression TSQualifiedName TSTypeAnnotation TSInterfaceBody TSTypeParameterInstantiation TSTypeParameterDeclaration TSExpressionWithTypeArguments TSEnumMember",
  node,
);
family(
  "Declaration EmptyStatement BlockStatement DebuggerStatement ExpressionStatement ReturnStatement ThrowStatement IfStatement WhileStatement ForStatement DoWhileStatement ForOfStatement ForInStatement SwitchStatement TryStatement BreakStatement ContinueStatement WithStatement LabeledStatement",
  stmt,
);
family(
  "VariableDeclaration ImportDeclaration ExportDeclaration ExportDefaultDeclaration ExportNamedDeclaration ExportAllDeclaration ClassDeclaration TSEnumDeclaration TSModuleDeclaration TSDeclareFunction",
  decl,
);
family("FunctionDeclaration", "Function " + decl);
family("FunctionExpression ArrowFunctionExpression", "Function " + expr);
family("ObjectMethod", "Function " + node);
family("ClassMethod ClassPrivateMethod", "Declaration Function " + stmt);
family(
  "ArrayPattern ObjectPattern AssignmentPattern RestElement",
  "Pattern " + node,
);
family(
  "Literal ThisExpression Super ArrayExpression ObjectExpression ClassExpression UnaryExpression UpdateExpression BinaryExpression LogicalExpression AssignmentExpression ConditionalExpression SequenceExpression NewExpression AwaitExpression YieldExpression TaggedTemplateExpression TemplateLiteral ChainExpression Import ImportExpression BindExpression JSXElement JSXFragment JSXExpressionContainer TSInstantiationExpression TSNonNullExpression",
  expr,
);
family(
  "StringLiteral NumericLiteral NullLiteral BooleanLiteral RegExpLiteral BigIntLiteral DecimalLiteral DirectiveLiteral JSXText",
  "Literal " + expr,
);
family(
  "Identifier TSAsExpression TSSatisfiesExpression TSTypeAssertion",
  "Expression Pattern " + node,
);
family(
  "JSXIdentifier TSTypeParameter",
  "Identifier Expression Pattern " + node,
);
family("MemberExpression CallExpression", "Expression ChainElement " + node);
for (const base of ["MemberExpression", "CallExpression"])
  family("Optional" + base, base + " Expression ChainElement " + node);
family("ModuleSpecifier", "Specifier " + node);
family(
  "ImportSpecifier ImportDefaultSpecifier ImportNamespaceSpecifier ExportSpecifier ExportDefaultSpecifier ExportNamespaceSpecifier",
  "ModuleSpecifier Specifier " + node,
);
family(
  "TSInterfaceDeclaration TSTypeAliasDeclaration",
  "Declaration TSHasOptionalTypeParameters " + stmt,
);
family(
  "TSPropertySignature TSMethodSignature TSIndexSignature",
  "Declaration TSHasOptionalTypeAnnotation " + stmt,
);
family(
  "TSTypeReference",
  "TSType TSHasOptionalTypeParameterInstantiation " + node,
);
family(
  "TSAnyKeyword TSBooleanKeyword TSBigIntKeyword TSIntrinsicKeyword TSNeverKeyword TSNullKeyword TSNumberKeyword TSObjectKeyword TSStringKeyword TSSymbolKeyword TSThisType TSUnknownKeyword TSVoidKeyword TSUndefinedKeyword TSArrayType TSConditionalType TSConstructorType TSFunctionType TSImportType TSIndexedAccessType TSInferType TSIntersectionType TSLiteralType TSMappedType TSNamedTupleMember TSOptionalType TSParenthesizedType TSRestType TSTupleType TSTypeLiteral TSTypeOperator TSTypePredicate TSTypeQuery TSUnionType",
  "TSType " + node,
);
function getSupertypeNames(tag) {
  if (!parents.has(tag)) throw new Error("Unknown AST type " + tag);
  return parents.get(tag).slice();
}
const is = (tag, value) =>
  !!value &&
  (tag === value.type || parents.get(value.type)?.includes(tag) === true);
function checker(name, check) {
  return {
    check,
    assert(v, deep) {
      if (!check(v, deep)) throw new TypeError("Expected " + name);
      return true;
    },
    toString() {
      return name;
    },
  };
}
const position = (p) =>
  p != null && Number.isInteger(p.line) && Number.isInteger(p.column);
const namedTypes = Object.create(null);
for (const tag of parents.keys())
  namedTypes[tag] = checker(tag, (v) => is(tag, v));
namedTypes.Position = checker("Position", position);
namedTypes.SourceLocation = checker(
  "SourceLocation",
  (v) => !!v && position(v.start) && position(v.end),
);
const builtInTypes = {};
for (const name of [
  "string",
  "number",
  "boolean",
  "function",
  "symbol",
  "undefined",
  "bigint",
])
  builtInTypes[name] = checker(name, (v) => typeof v === name);
for (const name of ["object", "array", "null", "Date", "RegExp"]) {
  const label = name[0].toUpperCase() + name.slice(1);
  builtInTypes[name] = checker(
    name,
    (v) => Object.prototype.toString.call(v) === "[object " + label + "]",
  );
}

const builders = Object.create(null),
  schemas = new Map();
function getBuilderName(tag) {
  return tag.replace(/^[A-Z]+(?=[A-Z][a-z]|$)|^[A-Z]/, (part) =>
    part.toLowerCase(),
  );
}
const required = Symbol("required"),
  list = () => [];
const computed = (entry, n) => (typeof entry === "function" ? entry(n) : entry);
function define(tag, args, extras = {}, hidden = {}, validate) {
  const name = getBuilderName(tag);
  const comment = parents.get(tag).includes("Comment");
  const spec = {
    ...Object.fromEntries(args.map((k) => [k, required])),
    ...extras,
  };
  const fields = comment
    ? ["value", "leading", "trailing", "type"]
    : ["type", ...Object.keys(spec)];
  const rules = {
    loc: null,
    ...(comment ? {} : { comments: null }),
    ...spec,
    ...hidden,
  };
  schemas.set(tag, { fields, rules });
  const entries = Object.entries(rules);
  function from(input) {
    const out = { type: tag };
    for (const [key, init] of entries) {
      const v = Object.hasOwn(input, key) ? input[key] : undefined;
      if (v === undefined && init === required)
        throw new TypeError(tag + " requires " + key);
      out[key] = v === undefined ? computed(init, out) : v;
    }
    if (validate) validate(out);
    return out;
  }
  function build(...values) {
    const input = {};
    for (let i = 0; i < args.length; i++) input[args[i]] = values[i];
    return from(input);
  }
  build.from = from;
  builders[name] = build;
}
function expectField(key, type) {
  return (n) => {
    if (typeof n[key] !== type)
      throw TypeError(n.type + "." + key + " must be " + type);
  };
}
const extra = (n) => ({ rawValue: n.value, raw: JSON.stringify(n.value) });
define("File", ["program", "name"], { name: null });
define("Program", ["body"], { directives: list, interpreter: null });
define("BlockStatement", ["body"], { directives: list });
define("ExpressionStatement", ["expression"]);
define("VariableDeclarator", ["id", "init"], { init: null });
define("VariableDeclaration", ["kind", "declarations"]);
define("ReturnStatement", ["argument"], { argument: null });
define("IfStatement", ["test", "consequent", "alternate"], { alternate: null });
for (const tag of ["Identifier", "JSXIdentifier"])
  define(
    tag,
    ["name"],
    { optional: false, typeAnnotation: null },
    {},
    expectField("name", "string"),
  );
define("Literal", ["value"]);
define(
  "StringLiteral",
  ["value"],
  { extra },
  {},
  expectField("value", "string"),
);
define(
  "NumericLiteral",
  ["value"],
  { raw: null, extra },
  {},
  expectField("value", "number"),
);
define("BooleanLiteral", ["value"], {}, {}, expectField("value", "boolean"));
define("NullLiteral", [], { value: null });
define("BinaryExpression", ["operator", "left", "right"]);
define("LogicalExpression", ["operator", "left", "right"]);
define("AssignmentExpression", ["operator", "left", "right"]);
define("ConditionalExpression", ["test", "consequent", "alternate"]);
define("UnaryExpression", ["operator", "argument", "prefix"], { prefix: true });
define("CallExpression", ["callee", "arguments"], {
  optional: false,
  typeArguments: null,
});
define("MemberExpression", ["object", "property", "computed"], {
  computed: (n) => !is("Identifier", n.property),
  optional: false,
});
define("ArrayExpression", ["elements"]);
define("ObjectExpression", ["properties"]);
define("ObjectPattern", ["properties"], {
  typeAnnotation: null,
  decorators: null,
});
define("ObjectProperty", ["key", "value"], {
  shorthand: false,
  accessibility: null,
  computed: false,
});
define("Property", ["kind", "key", "value"], {
  method: false,
  shorthand: false,
  computed: false,
  decorators: null,
});
define("SpreadElement", ["argument"]);
define("ImportDeclaration", ["specifiers", "source", "importKind"], {
  importKind: "value",
  assertions: list,
});
define("ImportSpecifier", ["imported", "local"], {
  local: null,
  id: null,
  name: null,
});
for (const tag of ["ImportDefaultSpecifier", "ImportNamespaceSpecifier"])
  define(tag, ["local"], { id: null, name: null });
define("JSXAttribute", ["name", "value"], { value: null });
define("JSXText", ["value", "raw"], { raw: (n) => n.value });
define("JSXMemberExpression", ["object", "property"]);
define("JSXExpressionContainer", ["expression"]);
define("JSXSpreadAttribute", ["argument"]);
define("JSXOpeningElement", ["name", "attributes", "selfClosing"], {
  attributes: list,
  selfClosing: false,
});
define("JSXClosingElement", ["name"]);
define(
  "JSXElement",
  ["openingElement", "closingElement", "children"],
  { closingElement: null, children: list },
  {
    name: (n) => n.openingElement.name,
    selfClosing: (n) => n.openingElement.selfClosing,
    attributes: (n) => n.openingElement.attributes,
  },
);
for (const tag of [
  "JSXEmptyExpression",
  "JSXOpeningFragment",
  "JSXClosingFragment",
])
  define(tag, []);
define("JSXFragment", ["openingFragment", "closingFragment", "children"], {
  children: list,
});
for (const tag of ["Line", "Block", "CommentLine", "CommentBlock"])
  define(tag, ["value", "leading", "trailing"], {
    leading: true,
    trailing: false,
  });
define("TSTypeAnnotation", ["typeAnnotation"]);
define("TSTypeReference", ["typeName", "typeParameters"], {
  typeParameters: null,
});
define("TSLiteralType", ["literal"]);
define("TSPropertySignature", ["key", "typeAnnotation", "optional"], {
  typeAnnotation: null,
  optional: false,
  computed: false,
  readonly: false,
  initializer: null,
});

const metadata = new Set([
  "start",
  "end",
  "loc",
  "range",
  "original",
  "tokens",
  "comments",
  "leadingComments",
  "trailingComments",
  "innerComments",
  "parent",
  "extra",
  "errors",
]);
// Identifier queries see type parameters as identifiers. Match Recast's
// child order even when a parser inserts the fields in source order.
const signature = [
  "id",
  "params",
  "body",
  "returnType",
  "typeParameters",
  "predicate",
];
const method = [...signature, "key", "decorators"];
const childOrder = new Map([
  ["ClassMethod", method],
  ["ClassPrivateMethod", method],
  ["ObjectMethod", method],
  ["FunctionDeclaration", signature],
  ["FunctionExpression", signature],
  ["ArrowFunctionExpression", signature],
  ["TSTypeAliasDeclaration", ["typeParameters", "id", "typeAnnotation"]],
  ["TSInterfaceDeclaration", ["typeParameters", "id", "extends", "body"]],
  ["TSTypeReference", ["typeParameters", "typeName"]],
  ["TSPropertySignature", ["typeAnnotation", "key", "initializer"]],
  ["ImportSpecifier", ["local", "imported"]],
]);
function getFieldNames(value) {
  if (!value.type) return Object.keys(value);
  const shape = schemas.get(value.type);
  const result = shape ? shape.fields.slice() : [];
  // Parsers attach additional TS nodes (type parameters, decorators) to
  // ordinary ESTree constructs. Include them once, never the token stream.
  for (const key of Object.keys(value)) {
    if (
      !metadata.has(key) &&
      (!shape || (key !== "type" && !Object.hasOwn(shape.rules, key)))
    )
      result.push(key);
  }
  const priority = childOrder.get(value.type);
  if (priority) {
    let slot = 1;
    for (const key of priority) {
      const index = result.indexOf(key);
      if (index >= 0) {
        if (index !== slot) result.splice(slot, 0, result.splice(index, 1)[0]);
        slot++;
      }
    }
  }
  return result;
}
function getFieldValue(value, key) {
  const actual = value[key];
  if (actual !== undefined) return actual;
  const rule = schemas.get(value.type)?.rules[key];
  return rule === required ? undefined : computed(rule, value);
}
function eachField(value, fn, scope) {
  for (const key of getFieldNames(value))
    fn.call(scope, key, getFieldValue(value, key));
}
function someField(value, fn, scope) {
  return getFieldNames(value).some((key) =>
    fn.call(scope, key, getFieldValue(value, key)),
  );
}
function astNodesAreEquivalent(left, right, problem) {
  function same(a, b) {
    if (a === b) return true;
    if (
      !a ||
      !b ||
      typeof a !== "object" ||
      typeof b !== "object" ||
      a.type !== b.type
    )
      return false;
    const array = Array.isArray(a);
    if (array !== Array.isArray(b) || (array && a.length !== b.length))
      return false;
    if (a instanceof RegExp || b instanceof RegExp)
      return (
        a instanceof RegExp &&
        b instanceof RegExp &&
        a.source === b.source &&
        a.flags === b.flags
      );
    const names = array
      ? Array.from({ length: a.length }, (_, i) => i)
      : new Set([...getFieldNames(a), ...getFieldNames(b)]);
    for (const key of names) {
      if (problem) problem.push(key);
      if (!same(getFieldValue(a, key), getFieldValue(b, key))) return false;
      if (problem) problem.pop();
    }
    return true;
  }
  if (problem) problem.length = 0;
  return same(left, right);
}
astNodesAreEquivalent.assert = (a, b) => {
  const diff = [];
  if (!astNodesAreEquivalent(a, b, diff))
    throw Error("AST mismatch at " + diff.join("."));
};
module.exports = {
  builders,
  namedTypes,
  builtInTypes,
  getSupertypeNames,
  getBuilderName,
  getFieldNames,
  getFieldValue,
  eachField,
  someField,
  astNodesAreEquivalent,
};
