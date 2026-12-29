"use strict";
const Scanner = require("./scanner.cjs");
const pairs = { "(": ")", "{": "}", "[": "]", "<": ">" };
const primitives = new Set([
  "any",
  "bigint",
  "boolean",
  "intrinsic",
  "never",
  "number",
  "object",
  "string",
  "symbol",
  "unknown",
  "undefined",
  "void",
  "null",
]);
module.exports = class Typed extends Scanner {
  // Structural types are not evaluated by either source reader. Retain their
  // original spelling, including comments, without inventing calls for methods.
  group() {
    const closing = pairs[this.t];
    if (typeof closing !== "string") this.error("Expected type delimiter");
    this.advance();
    while (this.t !== closing) {
      if (closing === ">" && this.t.startsWith(">")) {
        this.advance(this.i + 1);
        return;
      }
      if (!this.t || [")", "}", "]"].includes(this.t))
        this.error("Unclosed type group");
      if (Object.hasOwn(pairs, this.t)) this.group();
      else if (this.t === "`") this.template("type");
      else this.advance();
    }
    this.advance();
  }
  rawType(start, kind, fields = {}) {
    return this.node(start, kind, {
      ...fields,
      extra: { raw: this.s.slice(start, this.last) },
    });
  }
  generic(declaration = false) {
    const start = this.i;
    this.group();
    return this.rawType(
      start,
      declaration
        ? "TSTypeParameterDeclaration"
        : "TSTypeParameterInstantiation",
    );
  }
  annotation(predicate = false, arrowReturn = false) {
    const start = this.i;
    this.want(":");
    const typeAnnotation = this.typeExpr(predicate, 0, arrowReturn);
    return this.node(start, "TSTypeAnnotation", { typeAnnotation });
  }
  typeExpr(predicate = false, precedence = 0, arrowReturn = false) {
    const start = this.i;
    if (this.t === "|" || this.t === "&") this.advance();
    let type;
    if (this.t === "(" || this.t === "<") {
      if (this.t === "<") this.generic(true);
      if (this.t !== "(") this.error();
      this.group();
      if (!arrowReturn && this.eat("=>")) {
        this.typeExpr(true);
        type = this.rawType(start, "TSFunctionType");
      } else type = this.rawType(start, "TSParenthesizedType");
    } else if (this.t === "{" || this.t === "[") {
      const kind = this.t === "{" ? "TSTypeLiteral" : "TSTupleType";
      this.group();
      type = this.rawType(start, kind);
    } else if (this.t === "`") {
      this.template("type");
      type = this.rawType(start, "TSTemplateLiteralType");
    } else if (
      this.kind === "str" ||
      this.kind === "num" ||
      ["-", "true", "false"].includes(this.t)
    ) {
      this.eat("-");
      this.literal();
      type = this.rawType(start, "TSLiteralType");
    } else if (
      ["typeof", "keyof", "readonly", "unique", "infer", "asserts"].includes(
        this.t,
      )
    ) {
      const operator = this.advance();
      const typeAnnotation = this.typeExpr(false, 3);
      type = this.rawType(
        start,
        operator === "typeof" ? "TSTypeQuery" : "TSTypeOperator",
        { operator, typeAnnotation },
      );
    } else {
      let typeName = this.id();
      if (typeName.name === "import" && this.t === "(") this.group();
      while (this.eat("."))
        typeName = this.node(start, "TSQualifiedName", {
          left: typeName,
          right: this.id(),
        });
      const typeArguments =
        this.t === "<" && !this.newline ? this.generic() : null;
      const name = typeName.name;
      type = primitives.has(name)
        ? this.rawType(
            start,
            "TS" + name[0].toUpperCase() + name.slice(1) + "Keyword",
          )
        : this.rawType(start, "TSTypeReference", { typeName, typeArguments });
    }
    while (this.t === "[" && !this.newline) {
      this.group();
      type = this.rawType(
        start,
        this.s.slice(this.last - 2, this.last) === "[]"
          ? "TSArrayType"
          : "TSIndexedAccessType",
        { elementType: type },
      );
    }
    if (predicate && this.eat("is")) {
      this.typeExpr();
      return this.rawType(start, "TSTypePredicate");
    }
    for (const [op, rank, kind] of [
      ["&", 2, "TSIntersectionType"],
      ["|", 1, "TSUnionType"],
    ]) {
      if (precedence >= rank || this.t !== op) continue;
      const types = [type];
      while (this.eat(op)) types.push(this.typeExpr(false, rank));
      type = this.rawType(start, kind, { types });
    }
    if (!precedence && this.eat("extends")) {
      this.typeExpr(false, 1);
      this.want("?");
      this.typeExpr();
      this.want(":");
      this.typeExpr();
      type = this.rawType(start, "TSConditionalType");
    }
    return type;
  }
  typeDeclaration() {
    const start = this.i,
      kind = this.advance(),
      id = this.id();
    const typeParameters = this.t === "<" ? this.generic(true) : null;
    if (kind === "type") {
      this.want("=");
      const typeAnnotation = this.typeExpr();
      this.semi();
      return this.node(start, "TSTypeAliasDeclaration", {
        id,
        typeParameters,
        typeAnnotation,
      });
    }
    const bases = [];
    if (this.eat("extends"))
      do {
        bases.push(this.typeExpr());
      } while (this.eat(","));
    const pos = this.i;
    if (this.t !== "{") this.error();
    this.group();
    return this.node(start, "TSInterfaceDeclaration", {
      id,
      typeParameters,
      extends: bases,
      body: this.rawType(pos, "TSInterfaceBody"),
    });
  }
};
