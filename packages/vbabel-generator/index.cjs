"use strict";
const mapping = require("vgen-mapping");
const { TraceMap, originalPositionFor } = require("vtrace-mapping");
const typeNode = require("./types.cjs");
const ranks = new Map();
for (const [i, operators] of [
  "|| ??",
  "&&",
  "|",
  "^",
  "&",
  "== != === !==",
  "< <= >= > in instanceof",
  "<< >> >>>",
  "+ -",
  "* / %",
  "**",
].entries())
  for (const op of operators.split(" ")) ranks.set(op, 4 + i);
function rank(n) {
  switch (n.type) {
    case "SequenceExpression":
      return 1;
    case "YieldExpression":
    case "ArrowFunctionExpression":
    case "AssignmentExpression":
      return 2;
    case "ConditionalExpression":
      return 3;
    case "BinaryExpression":
    case "LogicalExpression":
      return ranks.get(n.operator);
    case "TSAsExpression":
    case "TSSatisfiesExpression":
      return 10;
    case "UnaryExpression":
    case "AwaitExpression":
      return 15;
    case "UpdateExpression":
      return 16;
    default:
      return 20;
  }
}
function mixed(a, b) {
  return (
    b.type === "LogicalExpression" &&
    (a.operator === "??") !== (b.operator === "??")
  );
}
function ambiguous(n) {
  return ["ObjectExpression", "FunctionExpression", "ClassExpression"].includes(
    n.type,
  );
}
function optional(n) {
  return (
    n.type === "OptionalMemberExpression" || n.type === "OptionalCallExpression"
  );
}
function quoted(text) {
  return JSON.stringify(text)
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}
// A source reader may retain comments on the File without attaching
// them to nested nodes. Only those comments need a statement anchor.
function unattached(file) {
  const remaining = new Set(file.comments);
  function visit(n) {
    if (!remaining.size || !n?.type) return;
    for (const key of [
      "leadingComments",
      "innerComments",
      "trailingComments",
    ]) {
      if (n[key]) for (const comment of n[key]) remaining.delete(comment);
    }
    for (const value of Object.values(n)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value?.type) visit(value);
    }
  }
  visit(file.program);
  return [...remaining];
}
class Printer {
  constructor(opts, source) {
    this.opts = opts;
    this.code = "";
    this.level = 0;
    this.row = 0;
    this.col = 0;
    this.seen = new Set();
    if (opts.sourceMaps) {
      this.map = new mapping.GenMapping({ sourceRoot: opts.sourceRoot });
      this.source = opts.sourceFileName || opts.filename || "unknown";
      if (opts.inputSourceMap) {
        this.input = new TraceMap(opts.inputSourceMap);
        for (const [i, sourceName] of this.input.resolvedSources.entries()) {
          const content = this.input.sourcesContent?.[i];
          if (content != null)
            mapping.setSourceContent(this.map, sourceName, content);
        }
      } else if (typeof source === "string")
        mapping.setSourceContent(this.map, this.source, source);
      else if (source)
        for (const [key, text] of Object.entries(source))
          mapping.setSourceContent(this.map, key, text);
    }
  }
  put(text) {
    if (!text) return;
    if (this.pending) {
      this.mapStart(this.pending);
      this.pending = null;
    }
    this.code += text;
    if (!this.map) return;
    const last = text.lastIndexOf("\n");
    if (last < 0) this.col += text.length;
    else {
      this.row += text.split("\n").length - 1;
      this.col = text.length - last - 1;
    }
  }
  newline() {
    this.put(this.opts.compact ? " " : "\n" + "  ".repeat(this.level));
  }
  // An expression and its first token can share a generated column.
  // Wait for actual output so the most specific position wins.
  mark(n) {
    if (this.map && n.loc?.start) this.pending = n;
  }
  mapStart(n) {
    const { line, column } = n.loc.start;
    const name =
      n.type === "Identifier" || n.type === "JSXIdentifier"
        ? (n.loc.identifierName ?? n.name)
        : undefined;
    if (this.input) {
      const origin = originalPositionFor(this.input, { line, column });
      if (origin.source == null)
        return mapping.maybeAddSegment(this.map, this.row, this.col);
      return mapping.maybeAddSegment(
        this.map,
        this.row,
        this.col,
        origin.source,
        origin.line - 1,
        origin.column,
        origin.name ?? name,
      );
    }
    mapping.maybeAddSegment(
      this.map,
      this.row,
      this.col,
      n.loc.filename || this.source,
      line - 1,
      column,
      name,
    );
  }
  comments(nodes) {
    if (!nodes || this.opts.comments === false) return;
    for (const n of nodes) {
      if (this.seen.has(n)) continue;
      this.seen.add(n);
      if (
        this.opts.shouldPrintComment &&
        !this.opts.shouldPrintComment(n.value)
      )
        continue;
      this.put(
        n.type === "CommentLine"
          ? "//" + n.value + "\n"
          : "/*" + n.value + "*/ ",
      );
    }
  }
  list(items, sep = ", ", floor = 2) {
    for (let i = 0; i < items.length; i++) {
      if (i) this.put(sep);
      this.emit(items[i], floor);
    }
  }
  statements(n, block) {
    const statements = n.directives?.length
      ? [...n.directives, ...n.body]
      : n.body;
    if (block) {
      this.put("{");
      this.level++;
    }
    this.comments(n.innerComments);
    for (let i = 0; i < statements.length; i++) {
      if (i || block) this.newline();
      if (this.loose?.length) {
        while (
          this.loose.length &&
          this.loose.at(-1).end <= statements[i].start
        )
          this.comments([this.loose.pop()]);
      }
      this.emit(statements[i]);
    }
    if (block) {
      this.level--;
      if (statements.length) this.newline();
      this.put("}");
    }
  }
  key(n) {
    if (n.computed) this.put("[");
    this.emit(n.key, 2);
    if (n.computed) this.put("]");
  }
  modifiers(n) {
    if (n.accessibility) this.put(n.accessibility + " ");
    if (n.static) this.put("static ");
    if (n.override) this.put("override ");
    if (n.readonly) this.put("readonly ");
  }
  signature(n) {
    const type = n.typeParameters;
    // A single unconstrained generic arrow otherwise looks like a JSX tag.
    if (
      n.type === "ArrowFunctionExpression" &&
      type?.params?.length === 1 &&
      !type.params[0].constraint &&
      !type.params[0].default
    ) {
      this.put("<");
      this.emit(type.params[0]);
      this.put(",>");
    } else if (
      n.type === "ArrowFunctionExpression" &&
      /^<[$\w]+>$/.test(type?.extra?.raw)
    ) {
      this.put(type.extra.raw.slice(0, -1) + ",>");
    } else this.emit(type);
    this.put("(");
    this.list(n.params);
    this.put(")");
    this.emit(n.returnType);
  }
  emit(n, min = 0, force = false) {
    if (!n) return;
    this.comments(n.leadingComments);
    const parens = force || rank(n) < min || n.extra?.parenthesized;
    if (parens) this.put("(");
    this.mark(n);
    this.body(n);
    if (parens) this.put(")");
    this.comments(n.trailingComments);
  }
  body(n) {
    switch (n.type) {
      case "File":
        if (this.opts.comments !== false && n.comments?.length)
          this.loose = unattached(n).reverse();
        this.emit(n.program);
        if (this.loose?.length) {
          this.newline();
          this.comments(this.loose.reverse());
        }
        return;
      case "Program":
        this.emit(n.interpreter);
        return this.statements(n, false);
      case "InterpreterDirective":
        return this.put("#!" + n.value + "\n");
      case "Directive":
        this.emit(n.value);
        return this.put(";");
      case "DirectiveLiteral":
      case "StringLiteral":
        return this.put(
          n.extra?.rawValue === n.value && n.extra.raw
            ? n.extra.raw
            : quoted(n.value),
        );
      case "NumericLiteral":
        return this.put(
          n.extra?.rawValue === n.value && n.extra.raw
            ? n.extra.raw
            : String(n.value),
        );
      case "BigIntLiteral":
        return this.put(String(n.value) + "n");
      case "BooleanLiteral":
        return this.put(String(n.value));
      case "NullLiteral":
        return this.put("null");
      case "RegExpLiteral":
        return this.put("/" + n.pattern + "/" + n.flags);
      case "ThisExpression":
        return this.put("this");
      case "Super":
        return this.put("super");
      case "Import":
        return this.put("import");
      case "PrivateName":
        this.put("#");
        return this.emit(n.id);
      case "Identifier":
        this.put(n.name);
        this.annotation(n);
        return;
      case "MetaProperty":
        this.emit(n.meta);
        this.put(".");
        return this.emit(n.property);
      case "BlockStatement":
      case "ClassBody":
        return this.statements(n, true);
      case "StaticBlock":
        this.put("static ");
        return this.statements(n, true);
      case "EmptyStatement":
        return this.put(";");
      case "DebuggerStatement":
        return this.put("debugger;");
      case "ExpressionStatement":
        this.emit(
          n.expression,
          0,
          ambiguous(n.expression) ||
            n.expression.left?.type === "ObjectPattern",
        );
        return this.put(";");
      case "VariableDeclaration":
        if (n.declare) this.put("declare ");
        this.declaration(n);
        return this.put(";");
      case "VariableDeclarator":
        this.emit(n.definite ? { ...n.id, definite: true } : n.id);
        if (n.init) {
          this.put(" = ");
          this.emit(n.init, 2);
        }
        return;
      case "ReturnStatement":
      case "ThrowStatement":
        this.put(n.type === "ReturnStatement" ? "return" : "throw");
        if (n.argument) {
          this.put(" ");
          if (n.argument.leadingComments?.length) {
            this.put("(");
            this.emit(n.argument);
            this.put(")");
          } else this.emit(n.argument);
        }
        return this.put(";");
      case "BreakStatement":
      case "ContinueStatement":
        this.put(n.type === "BreakStatement" ? "break" : "continue");
        if (n.label) {
          this.put(" ");
          this.emit(n.label);
        }
        return this.put(";");
      case "IfStatement":
        this.put("if (");
        this.emit(n.test);
        this.put(") ");
        if (
          n.alternate &&
          n.consequent.type === "IfStatement" &&
          !n.consequent.alternate
        ) {
          this.put("{ ");
          this.emit(n.consequent);
          this.put(" }");
        } else this.emit(n.consequent);
        if (n.alternate) {
          this.put(" else ");
          this.emit(n.alternate);
        }
        return;
      case "DoWhileStatement":
        this.put("do ");
        this.emit(n.body);
        this.put(" while (");
        this.emit(n.test);
        return this.put(");");
      case "WhileStatement":
        this.put("while (");
        this.emit(n.test);
        this.put(") ");
        return this.emit(n.body);
      case "ForStatement":
      case "ForOfStatement":
      case "ForInStatement": {
        this.put(n.await ? "for await (" : "for (");
        const init = n.init ?? n.left;
        if (init?.type === "VariableDeclaration") this.declaration(init);
        else this.emit(init);
        if (n.type === "ForStatement") {
          this.put("; ");
          this.emit(n.test);
          this.put("; ");
          this.emit(n.update);
        } else {
          this.put(n.type === "ForOfStatement" ? " of " : " in ");
          this.emit(n.right);
        }
        this.put(") ");
        return this.emit(n.body);
      }
      case "TryStatement":
        this.put("try ");
        this.emit(n.block);
        if (n.handler) {
          this.put(" ");
          this.emit(n.handler);
        }
        if (n.finalizer) {
          this.put(" finally ");
          this.emit(n.finalizer);
        }
        return;
      case "CatchClause":
        this.put("catch ");
        if (n.param) {
          this.put("(");
          this.emit(n.param);
          this.put(") ");
        }
        return this.emit(n.body);
      case "SwitchStatement":
        this.put("switch (");
        this.emit(n.discriminant);
        this.put(") {");
        this.level++;
        for (const part of n.cases) {
          this.newline();
          this.emit(part);
        }
        this.level--;
        this.newline();
        return this.put("}");
      case "SwitchCase":
        if (n.test) {
          this.put("case ");
          this.emit(n.test);
        } else this.put("default");
        this.put(":");
        this.level++;
        for (const s of n.consequent) {
          this.newline();
          this.emit(s);
        }
        this.level--;
        return;
      case "FunctionExpression":
      case "FunctionDeclaration":
        if (n.async) this.put("async ");
        this.put(n.generator ? "function*" : "function");
        if (n.id) {
          this.put(" ");
          this.emit(n.id);
        }
        this.signature(n);
        this.put(" ");
        return this.emit(n.body);
      case "ArrowFunctionExpression":
        if (n.async) this.put("async ");
        this.signature(n);
        this.put(" => ");
        return this.emit(n.body, 2, n.body.type === "ObjectExpression");
      case "ClassDeclaration":
      case "ClassExpression":
        this.put("class ");
        this.emit(n.id);
        this.emit(n.typeParameters);
        if (n.superClass) {
          this.put(" extends ");
          this.emit(n.superClass, 17);
          this.emit(n.superTypeArguments);
        }
        if (n.implements?.length) {
          this.put(" implements ");
          this.list(n.implements);
        }
        this.put(" ");
        return this.emit(n.body);
      case "ClassProperty":
      case "ClassPrivateProperty":
        this.modifiers(n);
        this.key(n);
        this.annotation(n);
        if (n.value) {
          this.put(" = ");
          this.emit(n.value, 2);
        }
        return this.put(";");
      case "ObjectMethod":
      case "ClassMethod":
      case "ClassPrivateMethod":
        this.modifiers(n);
        if (n.async) this.put("async ");
        if (n.kind === "get" || n.kind === "set") this.put(n.kind + " ");
        if (n.generator) this.put("*");
        this.key(n);
        if (n.optional) this.put("?");
        this.signature(n);
        this.put(" ");
        return this.emit(n.body);
      case "ObjectPattern":
      case "ObjectExpression":
        this.put("{");
        this.comments(n.innerComments);
        this.list(n.properties);
        this.put("}");
        return this.annotation(n);
      case "ObjectProperty": {
        const other =
          n.value.type === "AssignmentPattern" ? n.value.left : n.value;
        if (n.shorthand && !n.computed && n.key.name === other.name)
          return this.emit(n.value);
        this.key(n);
        this.put(": ");
        return this.emit(n.value, 2);
      }
      case "ArrayPattern":
      case "ArrayExpression":
        this.put("[");
        this.list(n.elements);
        if (n.elements.at(-1) === null) this.put(",");
        this.put("]");
        return this.annotation(n);
      case "SpreadElement":
      case "RestElement":
        this.put("...");
        this.emit(n.argument, 2);
        return this.annotation(n);
      case "ParenthesizedExpression":
        this.put("(");
        this.emit(n.expression);
        return this.put(")");
      case "SequenceExpression":
        return this.list(n.expressions);
      case "AssignmentPattern":
      case "AssignmentExpression":
        this.emit(n.left, 3);
        this.put(" " + (n.operator ?? "=") + " ");
        return this.emit(n.right, 2);
      case "BinaryExpression":
      case "LogicalExpression": {
        const p = rank(n),
          power = n.operator === "**";
        this.emit(
          n.left,
          p + Number(power),
          mixed(n, n.left) ||
            (power &&
              ["UnaryExpression", "AwaitExpression"].includes(n.left.type)),
        );
        this.put(" " + n.operator + " ");
        return this.emit(n.right, p + Number(!power), mixed(n, n.right));
      }
      case "UnaryExpression":
      case "AwaitExpression":
        this.put((n.operator ?? "await") + " ");
        return this.emit(n.argument, 15);
      case "UpdateExpression":
        if (n.prefix) this.put(n.operator);
        this.emit(n.argument, 16);
        if (!n.prefix) this.put(n.operator);
        return;
      case "YieldExpression":
        this.put(n.delegate ? "yield*" : "yield");
        if (n.argument) {
          this.put(" ");
          this.emit(n.argument, 2);
        }
        return;
      case "ConditionalExpression":
        this.emit(n.test, 4);
        this.put(" ? ");
        this.emit(n.consequent, 2);
        this.put(" : ");
        return this.emit(n.alternate, 2);
      case "MemberExpression":
      case "OptionalMemberExpression":
        this.emit(
          n.object,
          17,
          ambiguous(n.object) ||
            n.object.type === "NumericLiteral" ||
            (!optional(n) && optional(n.object)),
        );
        if (n.optional) this.put("?.");
        if (n.computed) {
          this.put("[");
          this.emit(n.property);
          this.put("]");
        } else {
          if (!n.optional) this.put(".");
          this.emit(n.property);
        }
        return;
      case "ImportExpression":
        this.put("import(");
        this.emit(n.source, 2);
        if (n.options) {
          this.put(", ");
          this.emit(n.options, 2);
        }
        return this.put(")");
      case "NewExpression":
      case "CallExpression":
      case "OptionalCallExpression":
        if (n.type === "NewExpression") this.put("new ");
        this.emit(
          n.callee,
          17,
          ambiguous(n.callee) ||
            (!optional(n) && optional(n.callee)) ||
            (n.type === "NewExpression" && n.callee.type === "CallExpression"),
        );
        if (n.optional) this.put("?.");
        this.emit(n.typeArguments);
        this.put("(");
        // A plugin can clone a typed binding as a call argument. Only the
        // declaration may carry that annotation in printed TypeScript.
        for (let i = 0; i < n.arguments.length; i++) {
          if (i) this.put(", ");
          const arg = n.arguments[i];
          this.emit(
            arg.type === "Identifier" && (arg.typeAnnotation || arg.optional)
              ? { ...arg, typeAnnotation: null, optional: false }
              : arg,
            2,
          );
        }
        return this.put(")");
      case "TaggedTemplateExpression":
        this.emit(n.tag, 17);
        this.emit(n.typeArguments);
        return this.emit(n.quasi);
      case "TemplateLiteral":
        this.put("`");
        for (let i = 0; i < n.quasis.length; i++) {
          this.put(n.quasis[i].value.raw);
          if (n.expressions[i]) {
            this.put("${");
            this.emit(n.expressions[i]);
            this.put("}");
          }
        }
        return this.put("`");
      case "TSAsExpression":
      case "TSSatisfiesExpression":
        this.emit(n.expression, 10);
        this.put(n.type === "TSAsExpression" ? " as " : " satisfies ");
        return this.emit(n.typeAnnotation);
      case "TSClassImplements":
        this.emit(n.expression);
        return this.emit(n.typeArguments);
      case "TSExportAssignment":
        this.put("export = ");
        this.emit(n.expression);
        return this.put(";");
      case "TSDeclareFunction":
        if (n.declare) this.put("declare ");
        this.put("function ");
        this.emit(n.id);
        this.signature(n);
        return this.put(";");
      case "TSNonNullExpression":
        this.emit(n.expression, 17);
        return this.put("!");
      case "ImportDeclaration":
      case "ExportNamedDeclaration":
      case "ExportDefaultDeclaration":
      case "ExportAllDeclaration":
        return this.module(n);
      case "JSXElement":
      case "JSXFragment":
      case "JSXExpressionContainer":
      case "JSXText":
      case "JSXAttribute":
      case "JSXSpreadAttribute":
      case "JSXIdentifier":
      case "JSXEmptyExpression":
      case "JSXMemberExpression":
      case "JSXOpeningElement":
      case "JSXClosingElement":
      case "JSXOpeningFragment":
      case "JSXClosingFragment":
        return this.jsx(n);
      default:
        if (n.type?.startsWith("TS")) return typeNode(this, n);
        throw new TypeError("Unsupported syntax node " + n.type);
    }
  }
  annotation(n) {
    if (n.optional) this.put("?");
    if (n.definite) this.put("!");
    this.emit(n.typeAnnotation);
  }
  declaration(n) {
    this.put(n.kind + " ");
    this.list(n.declarations);
  }
  module(n) {
    const input = n.type === "ImportDeclaration";
    this.put(input ? "import " : "export ");
    if (n.type === "ExportDefaultDeclaration") {
      this.put("default ");
      this.emit(n.declaration, 2);
      if (!n.declaration.type.endsWith("Declaration")) this.put(";");
      return;
    }
    if (n.declaration) return this.emit(n.declaration);
    if (n.importKind === "type" || n.exportKind === "type") this.put("type ");
    const items = n.specifiers || [];
    if (n.type === "ExportAllDeclaration") this.put("*");
    else if (!input || items.length) {
      let named = false;
      for (const [i, entry] of items.entries()) {
        if (i) this.put(", ");
        if (entry.type === "ImportDefaultSpecifier") {
          this.emit(entry.local);
          continue;
        }
        if (
          entry.type === "ImportNamespaceSpecifier" ||
          entry.type === "ExportNamespaceSpecifier"
        ) {
          this.put("* as ");
          this.emit(entry.local || entry.exported);
          continue;
        }
        if (!named) {
          this.put("{ ");
          named = true;
        }
        if (entry.importKind === "type" || entry.exportKind === "type")
          this.put("type ");
        const a = input ? entry.imported : entry.local,
          b = input ? entry.local : entry.exported;
        this.emit(a);
        if (a.type !== b.type || (a.name ?? a.value) !== (b.name ?? b.value)) {
          this.put(" as ");
          this.emit(b);
        }
      }
      if (named) this.put(" }");
      if (!items.length) this.put("{}");
    }
    if (n.source) {
      if (!input || items.length) this.put(" from ");
      this.emit(n.source);
    }
    if (n.attributes?.length) {
      this.put(" with { ");
      for (const [i, a] of n.attributes.entries()) {
        if (i) this.put(", ");
        this.emit(a.key);
        this.put(": ");
        this.emit(a.value);
      }
      this.put(" }");
    }
    this.put(";");
  }
  jsx(n) {
    switch (n.type) {
      case "JSXIdentifier":
        return this.put(n.name);
      case "JSXMemberExpression":
        this.emit(n.object);
        this.put(".");
        return this.emit(n.property);
      case "JSXElement":
      case "JSXFragment":
        this.emit(n.openingElement || n.openingFragment);
        this.list(n.children, "", 0);
        return this.emit(n.closingElement || n.closingFragment);
      case "JSXOpeningFragment":
        return this.put("<>");
      case "JSXClosingFragment":
        return this.put("</>");
      case "JSXOpeningElement":
        this.put("<");
        this.emit(n.name);
        this.emit(n.typeArguments);
        for (const a of n.attributes) {
          this.put(" ");
          this.emit(a);
        }
        return this.put(n.selfClosing ? " />" : ">");
      case "JSXClosingElement":
        this.put("</");
        this.emit(n.name);
        return this.put(">");
      case "JSXExpressionContainer":
        this.put("{");
        this.emit(n.expression);
        return this.put("}");
      case "JSXEmptyExpression":
        return this.comments(n.innerComments);
      case "JSXText":
        return this.put(
          n.extra?.rawValue === n.value
            ? n.extra.raw
            : n.value
                .replaceAll("&", "&amp;")
                .replaceAll("<", "&lt;")
                .replaceAll(">", "&gt;")
                .replaceAll("{", "&#123;")
                .replaceAll("}", "&#125;"),
        );
      case "JSXSpreadAttribute":
        this.put("{...");
        this.emit(n.argument, 2);
        return this.put("}");
      case "JSXAttribute":
        this.emit(n.name);
        if (n.value) {
          this.put("=");
          if (n.value.type === "StringLiteral")
            this.put(
              '"' +
                n.value.value
                  .replaceAll("&", "&amp;")
                  .replaceAll('"', "&quot;")
                  .replaceAll("<", "&lt;") +
                '"',
            );
          else this.emit(n.value);
        }
        return;
    }
  }
}
function generate(ast, options = {}, source) {
  if (!ast?.type) throw new TypeError("Expected a syntax node");
  const printer = new Printer(options, source);
  printer.emit(ast);
  const { code, map } = printer;
  if (!map)
    return { code, map: null, decodedMap: undefined, rawMappings: undefined };
  let encoded, decoded, raw;
  return {
    code,
    get map() {
      return (encoded ??= mapping.toEncodedMap(map));
    },
    get decodedMap() {
      return (decoded ??= mapping.toDecodedMap(map));
    },
    get rawMappings() {
      return (raw ??= mapping.allMappings(map));
    },
  };
}
module.exports = { generate, default: generate };
