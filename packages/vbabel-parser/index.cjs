"use strict";
const JSX = require("./jsx.cjs");
const binary = new Map();
for (const [rank, group] of [
  "|| ??",
  "&&",
  "|",
  "^",
  "&",
  "== != === !==",
  "< <= > >= in instanceof",
  "<< >> >>>",
  "+ -",
  "* / %",
  "**",
].entries())
  for (const op of group.split(" ")) binary.set(op, rank + 1);
const assignments = new Set(
  "= += -= *= /= %= **= ||= &&= ??= &= |= ^= <<= >>= >>>=".split(" "),
);
const prefix = new Set("! ~ + - typeof void delete await ++ --".split(" "));
const access = new Set(["private", "public", "protected"]);
function pattern(n) {
  if (!n) return n;
  if (n.type === "ObjectPattern" || n.type === "ArrayPattern") return n;
  if (n.type === "AssignmentPattern") {
    pattern(n.left);
    return n;
  }
  if (n.type === "ArrayExpression") {
    n.type = "ArrayPattern";
    n.elements.forEach(pattern);
  } else if (n.type === "ObjectExpression") {
    n.type = "ObjectPattern";
    for (const p of n.properties)
      pattern(p.type === "ObjectProperty" ? p.value : p);
  } else if (n.type === "SpreadElement") {
    n.type = "RestElement";
    pattern(n.argument);
  } else if (n.type === "AssignmentExpression" && n.operator === "=") {
    n.type = "AssignmentPattern";
    delete n.operator;
    pattern(n.left);
  } else if (n.type !== "Identifier" && n.type !== "MemberExpression")
    throw new SyntaxError("Invalid binding " + n.type);
  return n;
}
class Parser extends JSX {
  semi() {
    if (!this.eat(";") && this.t && this.t !== "}" && !this.newline)
      this.error("Expected a statement boundary");
  }
  expression() {
    const start = this.i,
      first = this.assign();
    if (this.t !== ",") return first;
    const expressions = [first];
    while (this.eat(",")) expressions.push(this.assign());
    return this.node(start, "SequenceExpression", { expressions });
  }
  assign() {
    const start = this.i;
    if (this.t === "yield") {
      this.advance();
      const delegate = this.eat("*"),
        argument =
          this.newline || !this.t || [";", ")", ",", "}"].includes(this.t)
            ? null
            : this.assign();
      return this.node(start, "YieldExpression", { delegate, argument });
    }
    let left = this.binary(1);
    if (this.t === "=>" && left.type === "Identifier" && !this.newline)
      return this.arrow(start, [left], false);
    if (this.eat("?")) {
      const consequent = this.assign();
      this.want(":");
      left = this.node(start, "ConditionalExpression", {
        test: left,
        consequent,
        alternate: this.assign(),
      });
    }
    if (!assignments.has(this.t)) return left;
    const operator = this.advance();
    if (
      operator === "=" &&
      ["ArrayExpression", "ObjectExpression"].includes(left.type)
    )
      pattern(left);
    if (
      ![
        "Identifier",
        "MemberExpression",
        "ObjectPattern",
        "ArrayPattern",
        "TSNonNullExpression",
      ].includes(left.type)
    )
      this.error("Invalid assignment", start);
    return this.node(start, "AssignmentExpression", {
      operator,
      left,
      right: this.assign(),
    });
  }
  binary(min) {
    const start = this.i;
    let left = this.unary();
    for (;;) {
      if (
        this.ts &&
        min <= 7 &&
        !this.newline &&
        (this.t === "as" || this.t === "satisfies")
      ) {
        const op = this.advance();
        left = this.node(
          start,
          op === "as" ? "TSAsExpression" : "TSSatisfiesExpression",
          { expression: left, typeAnnotation: this.typeExpr() },
        );
        continue;
      }
      const prec = binary.get(this.t);
      if (!prec || prec < min) break;
      const operator = this.advance();
      const right = this.binary(prec + (operator === "**" ? 0 : 1));
      left = this.node(
        start,
        prec <= 2 ? "LogicalExpression" : "BinaryExpression",
        { operator, left, right },
      );
    }
    return left;
  }
  unary() {
    const start = this.i;
    if (prefix.has(this.t)) {
      const operator = this.advance(),
        argument = this.unary();
      return operator === "await"
        ? this.node(start, "AwaitExpression", { argument })
        : this.node(
            start,
            operator === "++" || operator === "--"
              ? "UpdateExpression"
              : "UnaryExpression",
            { operator, prefix: true, argument },
          );
    }
    let value = this.suffix(start, this.atom(), true);
    if (!this.newline && (this.t === "++" || this.t === "--"))
      value = this.node(start, "UpdateExpression", {
        operator: this.advance(),
        prefix: false,
        argument: value,
      });
    return value;
  }
  suffix(start, base, calls) {
    let chain = false;
    for (;;) {
      if (this.ts && !this.newline && this.eat("!")) {
        base = this.node(start, "TSNonNullExpression", { expression: base });
        continue;
      }
      const optional = this.eat("?.");
      chain ||= optional;
      if (
        this.t === "[" ||
        (!optional && this.t === ".") ||
        (optional && this.kind === "id")
      ) {
        const computed = this.eat("[");
        if (!computed && !optional) this.want(".");
        const property = computed ? this.expression() : this.key();
        if (computed) this.want("]");
        base = this.node(
          start,
          chain ? "OptionalMemberExpression" : "MemberExpression",
          { object: base, computed, property, ...(chain && { optional }) },
        );
        continue;
      }
      if (!calls) break;
      let typeArguments;
      if (this.ts && this.t === "<") {
        typeArguments = this.attempt(() => {
          const group = this.generic();
          if (this.t !== "(" && this.t !== "`") this.error();
          return group;
        });
      }
      if (this.t === "(") {
        const args = this.args();
        base = this.node(
          start,
          chain ? "OptionalCallExpression" : "CallExpression",
          {
            callee: base,
            arguments: args,
            ...(chain && { optional }),
            ...(typeArguments && { typeArguments }),
          },
        );
      } else if (this.t === "`") {
        base = this.node(start, "TaggedTemplateExpression", {
          tag: base,
          quasi: this.template("tagged"),
          ...(typeArguments && { typeArguments }),
        });
      } else if (optional) this.error();
      else break;
    }
    return base;
  }
  args() {
    this.want("(");
    const args = [];
    while (this.t !== ")") {
      args.push(this.spread());
      if (!this.eat(",")) break;
    }
    this.want(")");
    return args;
  }
  spread() {
    const start = this.i;
    if (this.eat("..."))
      return this.node(start, "SpreadElement", { argument: this.assign() });
    return this.assign();
  }
  key() {
    const start = this.i;
    if (this.eat("#"))
      return this.node(start, "PrivateName", { id: this.id() });
    return this.kind === "str" || this.kind === "num"
      ? this.literal()
      : this.id();
  }
  atom() {
    const start = this.i;
    if (
      this.kind === "str" ||
      this.kind === "num" ||
      ["true", "false", "null"].includes(this.t)
    )
      return this.literal();
    if (this.t === "/" || this.t === "/=") return this.regexp();
    if (this.t === "`") return this.template();
    if (this.t === "[") return this.array();
    if (this.t === "{") return this.object();
    if (this.t === "this" || this.t === "super")
      return this.node(
        start,
        this.advance() === "this" ? "ThisExpression" : "Super",
        {},
      );
    if (this.t === "function") return this.func(false);
    if (this.t === "class") return this.classNode(false);
    if (this.t === "new" || this.t === "import") {
      const meta = this.id();
      if (this.eat("."))
        return this.node(start, "MetaProperty", { meta, property: this.id() });
      if (meta.name === "import") {
        const args = this.args();
        if (args.length < 1 || args.length > 2)
          this.error("Expected a module specifier");
        if (this.options.createImportExpressions === false) {
          const { name, ...callee } = meta;
          callee.type = "Import";
          return this.node(start, "CallExpression", {
            callee,
            arguments: args,
          });
        }
        return this.node(start, "ImportExpression", {
          source: args[0],
          options: args[1] ?? null,
        });
      }
      const pos = this.i;
      const callee = this.suffix(pos, this.atom(), false),
        typeArguments = this.ts && this.t === "<" ? this.generic() : null;
      return this.node(start, "NewExpression", {
        callee,
        arguments: this.t === "(" ? this.args() : [],
        ...(typeArguments && { typeArguments }),
      });
    }
    if (this.t === "async" || this.t === "(" || (this.ts && this.t === "<")) {
      if (this.t === "async" && this.ahead() === "function")
        return this.func(false);
      // Only speculate through the arrow. Its body is parsed exactly once.
      // Most groups are not arrows. A failed speculative read must never
      // parse nested initializers twice at each level of a parenthesized tree.
      const head =
        start < this.lastArrow &&
        (this.t !== "<" || this.maybeGenericArrow()) &&
        (this.t !== "(" || this.canEndInArrow()) &&
        this.attempt(() => {
          const async = this.eat("async");
          if (async && this.newline) this.error();
          const typeParameters =
            this.ts && this.t === "<" ? this.generic(true) : null;
          if (async && this.t === "(" && !this.canEndInArrow())
            this.error("Expression group");
          const params =
            this.t === "(" ? this.parameters() : async ? [this.id()] : null;
          if (!params) this.error();
          const returnType =
            this.ts && this.t === ":" ? this.annotation(true, true) : null;
          if (this.t !== "=>" || this.newline) this.error();
          return { params, async, typeParameters, returnType };
        });
      if (head) return this.arrow(start, head.params, head.async, head);
    }
    if (this.eat("(")) {
      const expression = this.expression();
      this.want(")");
      if (this.options.createParenthesizedExpressions)
        return this.node(start, "ParenthesizedExpression", { expression });
      expression.extra = {
        ...expression.extra,
        parenthesized: true,
        parenStart: start,
      };
      return expression;
    }
    if (this.jsx && this.t === "<") return this.element();
    if (
      this.kind === "id" &&
      ![
        "return",
        "const",
        "var",
        "let",
        "throw",
        "default",
        "case",
        "else",
        "if",
        "for",
        "while",
        "try",
        "catch",
        "export",
      ].includes(this.t)
    )
      return this.id();
    this.error();
  }
  maybeGenericArrow() {
    // A plain tag followed by content cannot be a type parameter list.
    const mark = this.save();
    try {
      this.advance();
      if (this.kind !== "id") return false;
      const modifier = this.advance();
      if (this.t === ">") return /^\s*(?:\(|\/)/.test(this.s.slice(this.next));
      return (
        [",", "=", "extends"].includes(this.t) ||
        (this.kind === "id" && modifier === "const")
      );
    } finally {
      this.restore(mark);
    }
  }
  canEndInArrow() {
    // Inspect only the signature, skipping nested groups. When a template
    // or possible regular expression intervenes, defer to the parser.
    const mark = this.save();
    let depth = 0;
    try {
      do {
        if (
          !this.t ||
          this.t === "`" ||
          this.t === "/" ||
          this.t === "/=" ||
          (this.jsx && this.t === "<")
        )
          return true;
        if (this.t === "(") depth++;
        if (this.t === ")") depth--;
        this.advance();
      } while (depth);
      return this.t === "=>" || (this.ts && this.t === ":");
    } finally {
      this.restore(mark);
    }
  }
  arrow(start, params, async, head = {}) {
    this.want("=>");
    return this.node(start, "ArrowFunctionExpression", {
      ...head,
      async,
      params,
      generator: false,
      id: null,
      body: this.t === "{" ? this.block() : this.assign(),
    });
  }
  array() {
    const start = this.i,
      elements = [];
    this.want("[");
    while (this.t !== "]") {
      elements.push(this.t === "," ? null : this.spread());
      if (!this.eat(",")) break;
    }
    this.want("]");
    return this.node(start, "ArrayExpression", { elements });
  }
  object() {
    const start = this.i,
      properties = [];
    this.want("{");
    while (this.t !== "}") {
      if (this.t === "...") properties.push(this.spread());
      else properties.push(this.member(false));
      if (!this.eat(",")) break;
    }
    this.want("}");
    return this.node(start, "ObjectExpression", { properties });
  }
  modifier(list) {
    return (
      list.includes(this.t) &&
      !["(", "=", ":", ",", ";", "}", "<"].includes(this.ahead())
    );
  }
  member(inClass, derived = false) {
    const start = this.i,
      flags = {};
    if (inClass) {
      if (this.ts && access.has(this.t)) flags.accessibility = this.advance();
      flags.static = this.modifier(["static"]) && this.eat("static");
      if (flags.static && this.t === "{")
        return this.node(start, "StaticBlock", { body: this.block().body });
      if (this.ts && this.modifier(["override"])) {
        const mark = this.save();
        this.advance();
        if (this.newline) this.restore(mark);
        else {
          if (!derived) this.error("Override requires a base class");
          flags.override = true;
        }
      }
      if (this.ts && this.modifier(["readonly"]))
        flags.readonly = this.eat("readonly");
    }
    const async = this.modifier(["async"]) && this.eat("async");
    const kind = this.modifier(["get", "set"]) ? this.advance() : null;
    const generator = this.eat("*"),
      computed = this.eat("[");
    const key = computed ? this.assign() : this.key();
    if (computed) this.want("]");
    if (this.ts && inClass && this.eat("?")) flags.optional = true;
    const prefix = key.type === "PrivateName" ? "ClassPrivate" : "Class";
    if (this.t === "(" || (this.ts && this.t === "<")) {
      const signature = this.signature();
      return this.node(start, inClass ? prefix + "Method" : "ObjectMethod", {
        ...flags,
        async,
        generator,
        computed,
        key,
        kind:
          kind ??
          (inClass && key.name === "constructor" && !flags.static
            ? "constructor"
            : "method"),
        ...signature,
        body: this.block(),
      });
    }
    if (kind || async || generator) this.error("Expected method arguments");
    if (inClass) {
      if (this.ts && !this.newline && this.eat("!")) {
        if (flags.optional || this.t !== ":")
          this.error("Expected a definite field annotation");
        flags.definite = true;
      }
      const typeAnnotation =
        this.ts && this.t === ":" ? this.annotation() : null;
      const value = this.eat("=") ? this.assign() : null;
      this.semi();
      return this.node(start, prefix + "Property", {
        ...flags,
        key,
        computed,
        value,
        typeAnnotation,
      });
    }
    const shorthand = !this.eat(":");
    if (shorthand && (computed || key.type !== "Identifier"))
      this.error("Missing property value");
    let value = shorthand ? { ...key } : this.assign();
    if (shorthand && this.eat("="))
      value = this.node(start, "AssignmentPattern", {
        left: value,
        right: this.assign(),
      });
    return this.node(start, "ObjectProperty", {
      computed,
      key,
      shorthand,
      value,
    });
  }
  binding(param = false) {
    const start = this.i;
    if (param && this.ts && (access.has(this.t) || this.t === "readonly")) {
      const accessibility = access.has(this.t) ? this.advance() : null,
        readonly = this.eat("readonly");
      return this.node(start, "TSParameterProperty", {
        accessibility,
        readonly,
        parameter: this.binding(true),
      });
    }
    if (param && this.eat("...")) {
      const argument =
        this.t === "["
          ? pattern(this.array())
          : this.t === "{"
            ? pattern(this.object())
            : this.id();
      const typeAnnotation =
        this.ts && this.t === ":" ? this.annotation() : null;
      return this.node(start, "RestElement", { argument, typeAnnotation });
    }
    const value =
      this.t === "["
        ? pattern(this.array())
        : this.t === "{"
          ? pattern(this.object())
          : this.id();
    if (this.ts) {
      if (param && this.eat("?")) value.optional = true;
      if (!param && this.eat("!")) value.definite = true;
      if (this.t === ":") value.typeAnnotation = this.annotation();
      if (value.typeAnnotation || value.optional) {
        value.end = this.last;
        value.loc.end = this.point(this.last);
        if (value.range) value.range[1] = this.last;
      }
    }
    if (param && this.eat("="))
      return this.node(start, "AssignmentPattern", {
        left: value,
        right: this.assign(),
      });
    return value;
  }
  parameters() {
    this.want("(");
    const params = [];
    while (this.t !== ")") {
      params.push(this.binding(true));
      if (!this.eat(",")) break;
    }
    this.want(")");
    return params;
  }
  signature() {
    const typeParameters =
      this.ts && this.t === "<" ? this.generic(true) : null;
    const params = this.parameters();
    const returnType = this.ts && this.t === ":" ? this.annotation(true) : null;
    return { typeParameters, params, returnType };
  }
  func(declaration, anonymous = false) {
    const start = this.i,
      async = this.eat("async");
    this.want("function");
    const generator = this.eat("*"),
      id = this.kind === "id" || (declaration && !anonymous) ? this.id() : null;
    const signature = this.signature();
    if (
      declaration &&
      this.ts &&
      this.t !== "{" &&
      (this.t === ";" || this.newline || !this.t)
    ) {
      this.semi();
      return this.rawType(start, "TSDeclareFunction", {
        async,
        generator,
        id,
        ...signature,
      });
    }
    return this.node(
      start,
      declaration ? "FunctionDeclaration" : "FunctionExpression",
      { async, generator, id, ...signature, body: this.block() },
    );
  }
  classNode(declaration, anonymous = false) {
    const start = this.i;
    this.want("class");
    const id =
      (this.kind === "id" && this.t !== "extends") ||
      (declaration && !anonymous)
        ? this.id()
        : null;
    const typeParameters =
      this.ts && this.t === "<" ? this.generic(true) : null;
    const superClass = this.eat("extends") ? this.unary() : null;
    const superTypeArguments =
      superClass && this.ts && this.t === "<" ? this.generic() : null;
    const interfaces = [];
    if (this.ts && this.eat("implements")) {
      do {
        const from = this.i;
        let expression = this.id();
        while (this.eat("."))
          expression = this.node(from, "MemberExpression", {
            object: expression,
            computed: false,
            property: this.id(),
          });
        const typeArguments = this.t === "<" ? this.generic() : null;
        interfaces.push(
          this.rawType(from, "TSClassImplements", {
            expression,
            typeArguments,
          }),
        );
      } while (this.eat(",") && this.t !== "{");
    }
    const pos = this.i;
    this.want("{");
    const body = [];
    while (this.t !== "}")
      if (!this.eat(";")) body.push(this.member(true, Boolean(superClass)));
    this.advance();
    return this.node(
      start,
      declaration ? "ClassDeclaration" : "ClassExpression",
      {
        id,
        typeParameters,
        superClass,
        superTypeArguments,
        ...(interfaces.length && { implements: interfaces }),
        body: this.node(pos, "ClassBody", { body }),
      },
    );
  }
  block() {
    const start = this.i;
    this.want("{");
    const body = [];
    while (this.t !== "}") body.push(this.statement());
    this.advance();
    return this.node(start, "BlockStatement", { body, directives: [] });
  }
  variables(loop = false, ambient = false) {
    const start = this.i,
      kind = this.advance(),
      declarations = [];
    do {
      const from = this.i,
        id = this.binding(),
        init = this.eat("=") ? this.assign() : null;
      if (
        !ambient &&
        !init &&
        kind === "const" &&
        !(loop && ["of", "in"].includes(this.t))
      )
        this.error("Expected initializer");
      declarations.push(this.node(from, "VariableDeclarator", { id, init }));
    } while (this.eat(","));
    if (!loop) this.semi();
    return this.node(start, "VariableDeclaration", { kind, declarations });
  }
  source() {
    if (this.kind !== "str") this.error("Expected module name");
    return this.literal();
  }
  specifiers(input) {
    const items = [];
    this.want("{");
    while (this.t !== "}") {
      const pos = this.i;
      const typed =
        this.ts &&
        this.modifier(["type"]) &&
        this.ahead() !== "as" &&
        this.eat("type");
      const orig = this.kind === "str" ? this.source() : this.id();
      const alias = this.eat("as")
        ? this.kind === "str"
          ? this.source()
          : this.id()
        : { ...orig };
      items.push(
        this.node(
          pos,
          input ? "ImportSpecifier" : "ExportSpecifier",
          input
            ? {
                imported: orig,
                local: alias,
                importKind: typed ? "type" : "value",
              }
            : {
                local: orig,
                exported: alias,
                exportKind: typed ? "type" : "value",
              },
        ),
      );
      if (!this.eat(",")) break;
    }
    this.want("}");
    return items;
  }
  importNode() {
    const start = this.i;
    this.want("import");
    const specifiers = [];
    const importKind =
      this.ts && this.t === "type" && this.ahead() !== "from"
        ? this.advance()
        : "value";
    if (this.kind !== "str") {
      let more = true;
      if (this.kind === "id") {
        specifiers.push(
          this.node(this.i, "ImportDefaultSpecifier", { local: this.id() }),
        );
        more = this.eat(",");
      }
      if (more) {
        const pos = this.i;
        if (this.eat("*")) {
          this.want("as");
          specifiers.push(
            this.node(pos, "ImportNamespaceSpecifier", { local: this.id() }),
          );
        } else specifiers.push(...this.specifiers(true));
      }
      this.want("from");
    }
    const source = this.source();
    this.semi();
    return this.node(start, "ImportDeclaration", {
      importKind,
      specifiers,
      source,
      attributes: [],
    });
  }
  exportNode() {
    const start = this.i;
    this.want("export");
    if (this.ts && this.eat("=")) {
      const expression = this.assign();
      this.semi();
      return this.node(start, "TSExportAssignment", { expression });
    }
    if (this.eat("default")) {
      let declaration;
      if (
        this.t === "function" ||
        (this.t === "async" && this.ahead() === "function")
      )
        declaration = this.func(true, true);
      else if (this.t === "class") declaration = this.classNode(true, true);
      else {
        declaration = this.assign();
        this.semi();
      }
      return this.node(start, "ExportDefaultDeclaration", { declaration });
    }
    const exportKind =
      this.ts && ["type", "interface"].includes(this.t) ? "type" : "value";
    if (exportKind === "type" && ["{", "*"].includes(this.ahead()))
      this.advance();
    if (this.eat("*")) {
      this.want("from");
      const source = this.source();
      this.semi();
      return this.node(start, "ExportAllDeclaration", {
        source,
        exportKind,
        attributes: [],
      });
    }
    let declaration = null,
      specifiers = [],
      source = null;
    if (this.t === "{") {
      specifiers = this.specifiers(false);
      if (this.eat("from")) source = this.source();
      this.semi();
    } else declaration = this.statement();
    return this.node(start, "ExportNamedDeclaration", {
      exportKind,
      declaration,
      specifiers,
      source,
      attributes: [],
    });
  }
  condition() {
    this.want("(");
    const test = this.expression();
    this.want(")");
    return test;
  }
  loop() {
    const start = this.i;
    this.want("for");
    const awaited = this.eat("await");
    this.want("(");
    const init =
      this.t === ";"
        ? null
        : ["var", "let", "const"].includes(this.t)
          ? this.variables(true)
          : this.expression();
    if (this.t === "of" || this.t === "in") {
      const kind =
        this.advance() === "of" ? "ForOfStatement" : "ForInStatement";
      const right = this.expression();
      this.want(")");
      return this.node(start, kind, {
        left: init,
        right,
        await: awaited,
        body: this.statement(),
      });
    }
    this.want(";");
    const test = this.t === ";" ? null : this.expression();
    this.want(";");
    const update = this.t === ")" ? null : this.expression();
    this.want(")");
    return this.node(start, "ForStatement", {
      init,
      test,
      update,
      body: this.statement(),
    });
  }
  statement() {
    const start = this.i;
    if (this.t === "{") return this.block();
    if (this.eat(";")) return this.node(start, "EmptyStatement", {});
    if (this.t === "import" && !["(", "."].includes(this.ahead()))
      return this.importNode();
    if (this.t === "export") return this.exportNode();
    if (
      this.ts &&
      this.t === "declare" &&
      ["module", "global", "namespace", "const", "let", "var"].includes(
        this.ahead(),
      )
    ) {
      this.advance();
      if (["const", "let", "var"].includes(this.t)) {
        const { kind, declarations } = this.variables(false, true);
        return this.node(start, "VariableDeclaration", {
          kind,
          declarations,
          declare: true,
        });
      }
      const kind = this.t;
      if (kind !== "global") this.advance();
      const id = this.kind === "str" ? this.literal() : this.id();
      let body = null;
      if (this.t === "{") {
        const pos = this.i;
        this.group();
        body = this.rawType(pos, "TSModuleBlock");
      } else this.semi();
      return this.rawType(start, "TSModuleDeclaration", {
        declare: true,
        id,
        kind,
        body,
      });
    }
    if (this.t === "class") return this.classNode(true);
    if (
      this.t === "function" ||
      (this.t === "async" && this.ahead() === "function")
    )
      return this.func(true);
    if (["const", "var", "let"].includes(this.t)) return this.variables();
    if (
      this.ts &&
      ["type", "interface"].includes(this.t) &&
      /^[\w$]/.test(this.ahead())
    )
      return this.typeDeclaration();
    if (this.t === "for") return this.loop();
    if (this.eat("do")) {
      const body = this.statement();
      this.want("while");
      const test = this.condition();
      this.eat(";");
      return this.node(start, "DoWhileStatement", { body, test });
    }
    if (this.eat("while"))
      return this.node(start, "WhileStatement", {
        test: this.condition(),
        body: this.statement(),
      });
    if (this.eat("if")) {
      const test = this.condition(),
        consequent = this.statement(),
        alternate = this.eat("else") ? this.statement() : null;
      return this.node(start, "IfStatement", { test, consequent, alternate });
    }
    if (this.eat("switch")) {
      const discriminant = this.condition(),
        cases = [];
      this.want("{");
      while (this.t !== "}") {
        const pos = this.i;
        let test = null;
        if (!this.eat("default")) {
          this.want("case");
          test = this.expression();
        }
        this.want(":");
        const consequent = [];
        while (!["case", "default", "}"].includes(this.t))
          consequent.push(this.statement());
        cases.push(this.node(pos, "SwitchCase", { test, consequent }));
      }
      this.advance();
      return this.node(start, "SwitchStatement", { discriminant, cases });
    }
    if (this.eat("try")) {
      const block = this.block(),
        pos = this.i;
      let handler = null;
      if (this.eat("catch")) {
        let param = null;
        if (this.eat("(")) {
          param = this.binding();
          this.want(")");
        }
        handler = this.node(pos, "CatchClause", { param, body: this.block() });
      }
      const finalizer = this.eat("finally") ? this.block() : null;
      if (!handler && !finalizer) this.error("Expected catch or finally");
      return this.node(start, "TryStatement", { block, handler, finalizer });
    }
    if (this.t === "return" || this.t === "throw") {
      const kind = this.advance();
      const argument =
        this.newline || !this.t || this.t === ";" || this.t === "}"
          ? null
          : this.expression();
      if (kind === "throw" && !argument) this.error("Expected exception");
      this.semi();
      return this.node(
        start,
        kind === "throw" ? "ThrowStatement" : "ReturnStatement",
        { argument },
      );
    }
    if (this.t === "break" || this.t === "continue") {
      const kind = this.advance();
      const label = this.kind === "id" && !this.newline ? this.id() : null;
      this.semi();
      return this.node(
        start,
        kind === "break" ? "BreakStatement" : "ContinueStatement",
        { label },
      );
    }
    const expression = this.expression();
    if (
      expression.type === "Identifier" &&
      expression.start === start &&
      this.eat(":")
    ) {
      return this.node(start, "LabeledStatement", {
        label: expression,
        body: this.statement(),
      });
    }
    this.semi();
    return this.node(start, "ExpressionStatement", { expression });
  }
  file() {
    const body = [];
    while (this.t) body.push(this.statement());
    let sourceType = this.options.sourceType ?? "script";
    if (sourceType === "unambiguous")
      sourceType = body.some((n) => /^(Import|Export)/.test(n.type))
        ? "module"
        : "script";
    const program = this.node(
      0,
      "Program",
      { sourceType, interpreter: this.shebang, body, directives: [] },
      this.s.length,
    );
    return this.node(
      0,
      "File",
      { program, comments: this.comments, errors: [] },
      this.s.length,
    );
  }
}
function parse(source, options) {
  return new Parser(source, options).file();
}
function parseExpression(source, options) {
  const parser = new Parser(source, options);
  const expression = parser.expression();
  if (parser.t) parser.error();
  return expression;
}
// Babel Core re-exports this vocabulary when it loads the parser. These
// descriptors cover the public labels used by source-analysis consumers.
const tokTypes = {};
for (const [key, label] of Object.entries({
  name: "name",
  num: "num",
  string: "string",
  bigint: "bigint",
  regexp: "regexp",
  eof: "eof",
  braceL: "{",
  braceR: "}",
  bracketL: "[",
  bracketR: "]",
  parenL: "(",
  parenR: ")",
  comma: ",",
  semi: ";",
  colon: ":",
  dot: ".",
  question: "?",
  questionDot: "?.",
  arrow: "=>",
  ellipsis: "...",
  eq: "=",
  jsxName: "jsxName",
  jsxText: "jsxText",
  jsxTagStart: "jsxTagStart",
  jsxTagEnd: "jsxTagEnd",
}))
  tokTypes[key] = Object.freeze({ label });
for (const keyword of "function class extends this super return if else for while switch case default try catch finally break continue throw const var import export new true false null typeof void delete in instanceof".split(
  " ",
)) {
  tokTypes["_" + keyword] = Object.freeze({ label: keyword, keyword });
}
Object.freeze(tokTypes);
module.exports = { parse, parseExpression, tokTypes };
