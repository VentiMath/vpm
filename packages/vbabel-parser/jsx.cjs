"use strict";
const Typed = require("./types.cjs");
const entities = {
  lt: "<",
  gt: ">",
  amp: "&",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
};
function unescapeText(s) {
  return s.replace(/&(#x[\da-fA-F]+|#\d+|\w+);/g, (raw, name) =>
    name[0] === "#"
      ? String.fromCodePoint(
          name[1] === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1)),
        )
      : Object.hasOwn(entities, name)
        ? entities[name]
        : raw,
  );
}
module.exports = class JSX extends Typed {
  jsxName() {
    const start = this.i;
    if (this.kind !== "id") this.error("Expected JSX name");
    this.advance();
    // A hyphen may precede a digit inside a JSX name.
    if (this.t === "-" && this.i === this.last) {
      let end = this.i;
      while (end < this.s.length && /[\w$-]/.test(this.s[end])) end++;
      this.advance(end);
    }
    let name = this.node(start, "JSXIdentifier", {
      name: this.s.slice(start, this.last),
    });
    while (this.eat("."))
      name = this.node(start, "JSXMemberExpression", {
        object: name,
        property: this.node(this.i, "JSXIdentifier", { name: this.id().name }),
      });
    return name;
  }
  jsxExpression() {
    const start = this.i;
    this.want("{");
    const expression =
      this.t === "}"
        ? this.node(this.last, "JSXEmptyExpression", {}, this.i)
        : this.expression();
    if (this.t !== "}") this.error("Expected closing brace");
    return this.node(
      start,
      "JSXExpressionContainer",
      { expression },
      this.next,
    );
  }
  // A child ends in text mode. Only the outermost element resumes JS scanning.
  element(nested = false) {
    const start = this.i;
    this.want("<");
    const fragment = this.t === ">",
      name = fragment ? null : this.jsxName(),
      attributes = [];
    const typeArguments = this.ts && this.t === "<" ? this.generic() : null;
    while (this.t !== "/" && this.t[0] !== ">") {
      const from = this.i;
      if (this.eat("{")) {
        this.want("...");
        const argument = this.assign();
        this.want("}");
        attributes.push(this.node(from, "JSXSpreadAttribute", { argument }));
      } else {
        const key = this.jsxName();
        let value = null;
        if (this.t === "=") {
          // A backslash in a quoted JSX attribute is a literal character.
          let pos = this.next;
          while (/\s/.test(this.s[pos])) pos++;
          const quote = this.s[pos];
          if (quote === '"' || quote === "'") {
            const end = this.s.indexOf(quote, pos + 1);
            if (end < 0) this.error("Unterminated JSX attribute", pos);
            const rawValue = unescapeText(
              this.s.slice(pos + 1, end).replaceAll("\r\n", "\n"),
            );
            this.advance(end + 1);
            value = this.node(
              pos,
              "StringLiteral",
              {
                value: rawValue,
                extra: { raw: this.s.slice(pos, end + 1), rawValue },
              },
              end + 1,
            );
          } else {
            this.advance();
            if (this.t === "{") {
              value = this.jsxExpression();
              this.advance(value.end);
            } else if (this.t === "<") value = this.element();
            else this.error("Invalid JSX attribute");
          }
        }
        attributes.push(this.node(from, "JSXAttribute", { name: key, value }));
      }
    }
    const selfClosing = this.eat("/");
    // In text mode the equals sign after ">" is content, even when
    // the JavaScript scanner read the two characters as one operator.
    if (this.t[0] !== ">" || (selfClosing && this.t !== ">")) this.error();
    let end = this.i + 1;
    const opening = this.node(
      start,
      fragment ? "JSXOpeningFragment" : "JSXOpeningElement",
      fragment ? {} : { name, attributes, selfClosing, typeArguments },
      end,
    );
    let closing = null;
    const children = [];
    while (!selfClosing) {
      if (end >= this.s.length) this.error("Unclosed JSX element", start);
      const from = end;
      if (this.s.startsWith("</", from)) {
        this.advance(from + 2);
        const tag = fragment ? null : this.jsxName();
        if (
          this.t !== ">" ||
          (!fragment &&
            this.s.slice(name.start, name.end) !==
              this.s.slice(tag.start, tag.end))
        )
          this.error("Wrong closing tag", from);
        end = this.next;
        closing = this.node(
          from,
          fragment ? "JSXClosingFragment" : "JSXClosingElement",
          fragment ? {} : { name: tag },
          end,
        );
        break;
      }
      if (this.s[from] === "<" || this.s[from] === "{") {
        this.advance(from);
        const child =
          this.t === "{" ? this.jsxExpression() : this.element(true);
        children.push(child);
        end = child.end;
      } else {
        while (
          end < this.s.length &&
          this.s[end] !== "<" &&
          this.s[end] !== "{"
        )
          end++;
        const raw = this.s.slice(from, end),
          value = unescapeText(raw);
        children.push(
          this.node(
            from,
            "JSXText",
            { value, extra: { raw, rawValue: value } },
            end,
          ),
        );
      }
    }
    if (!nested) this.advance(end);
    return this.node(
      start,
      fragment ? "JSXFragment" : "JSXElement",
      fragment
        ? { openingFragment: opening, children, closingFragment: closing }
        : { openingElement: opening, children, closingElement: closing },
      end,
    );
  }
};
