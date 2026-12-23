"use strict";
const { tokenize } = require("vcsstools-css-tokenizer");

class List extends Array {
  get first() {
    return this[0] ?? null;
  }
  get last() {
    return this.at(-1) ?? null;
  }
  get isEmpty() {
    return this.length === 0;
  }
  toArray() {
    return Array.from(this);
  }
  appendData(node) {
    this.push(node);
    return this;
  }
  prependData(node) {
    this.unshift(node);
    return this;
  }
}
function node(type, fields) {
  return { type, loc: null, ...fields };
}
function box(type, items) {
  return node(type, {
    children: items instanceof List ? items : List.from(items),
  });
}
function named(type, name) {
  return node(type, { name });
}
function literal(type, value) {
  return node(type, { value });
}
function fail(message = "Unexpected input") {
  throw new SyntaxError(message);
}
// Reduce balanced components before splitting on commas, braces or
// semicolons. Delimiters inside functions and attribute values are local.
function groups(source) {
  const stack = [],
    parts = [];
  let output = parts;
  for (const [kind, text, start, end, info] of tokenize({ css: source })) {
    if (kind === "EOF-token" || kind === "comment") continue;
    if (kind === "bad-string-token" || kind === "bad-url-token") fail();
    const token = { kind, text, info, start, end: end + 1 };
    if (text === ")" || text === "]" || text === "}") {
      const top = stack.pop();
      if (!top || top.element.close !== text) fail();
      output = top.parent;
      top.element.end = end + 1;
    } else {
      output.push(token);
      if (
        kind === "function-token" ||
        text === "(" ||
        text === "[" ||
        text === "{"
      ) {
        if (stack.length >= 128)
          throw new RangeError("CSS nesting exceeds 128 levels");
        token.close = text === "[" ? "]" : text === "{" ? "}" : ")";
        stack.push({ parent: output, element: token });
        output = token.parts = [];
      }
    }
  }
  for (const frame of stack) frame.element.end = source.length;
  return parts;
}
const space = (t) => t.kind === "whitespace-token";
const compact = (tokens) => tokens.filter((t) => !space(t));
function split(tokens, separator) {
  const chunks = [[]];
  for (const token of tokens)
    if (token.text === separator) chunks.push([]);
    else chunks.at(-1).push(token);
  return chunks;
}
function parse(source, opts = {}) {
  if (typeof source !== "string") throw new TypeError("CSS text required");
  const raw = (t) => (t.length ? source.slice(t[0].start, t.at(-1).end) : "");
  const tokens = groups(source);
  function components(parts) {
    const items = new List();
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i],
        { kind, text, info, parts: children } = part;
      if (space(part)) continue;
      switch (kind) {
        case "ident-token":
          items.push(named("Identifier", text));
          break;
        case "string-token":
          items.push(literal("String", info.value));
          break;
        case "hash-token":
          items.push(literal("Hash", text.slice(1)));
          break;
        case "dimension-token":
          items.push(
            node("Dimension", {
              value: text.slice(0, -info.unit.length),
              unit: info.unit,
            }),
          );
          break;
        case "percentage-token":
          items.push(literal("Percentage", text.slice(0, -1)));
          break;
        case "number-token":
          items.push(literal("Number", text));
          break;
        case "url-token":
          items.push(literal("Url", info.value));
          break;
        case "function-token": {
          const name = text.slice(0, -1);
          if (/^url$/i.test(name)) {
            const arg = compact(children);
            if (arg.length !== 1 || arg[0].kind !== "string-token") fail();
            items.push(literal("Url", arg[0].info.value));
            break;
          }
          const comma =
            name === "var" && !opts.parseCustomProperty
              ? children.findIndex((t) => t.text === ",")
              : -1;
          const inner = components(
            comma < 0 ? children : children.slice(0, comma + 1),
          );
          if (comma >= 0)
            inner.push(literal("Raw", raw(children.slice(comma + 1))));
          items.push(node("Function", { name, children: inner }));
          break;
        }
        default:
          if (text === "(" || text === "[")
            items.push(
              box(
                text === "(" ? "Parentheses" : "Brackets",
                components(children),
              ),
            );
          else if (/^[,/*+-]$/.test(text)) {
            const op =
              text === "-" || text === "+"
                ? (i && space(parts[i - 1]) ? " " : "") +
                  text +
                  (parts[i + 1] && space(parts[i + 1]) ? " " : "")
                : text;
            items.push(literal("Operator", op));
          } else fail();
      }
    }
    return items;
  }
  function value(parts) {
    return box("Value", components(parts));
  }
  function identifier(t) {
    if (t?.kind !== "ident-token") fail("Identifier is expected");
    return t.text;
  }
  function attr(token) {
    const t = compact(token.parts);
    let i = 0,
      name = "";
    if (t[0]?.text === "|") {
      name = "|";
      i++;
    } else if (t[1]?.text === "|" && t[2]?.text !== "=") {
      name = t[0].text + "|";
      i += 2;
    }
    const key = named("Identifier", name + identifier(t[i++]));
    let matcher = null,
      val = null,
      flags = null;
    if (i < t.length) {
      matcher = t[i++].text;
      if (matcher !== "=" && t[i]?.text === "=") matcher += t[i++].text;
      if (!/^[~|$*^]?=$/.test(matcher)) fail();
      if (t[i]?.kind === "string-token")
        val = literal("String", t[i++].info.value);
      else val = named("Identifier", identifier(t[i++]));
      if (i < t.length) flags = identifier(t[i++]);
    }
    if (i !== t.length) fail();
    return node("AttributeSelector", { name: key, matcher, value: val, flags });
  }
  function nth(parts) {
    const of = parts.findIndex(
      (t) => t.kind === "ident-token" && t.text.toLowerCase() === "of",
    );
    const expr = raw(of < 0 ? parts : parts.slice(0, of))
      .replace(/\s/g, "")
      .toLowerCase();
    let nth;
    if (expr === "odd" || expr === "even") nth = named("Identifier", expr);
    else if (/^[+-]?\d+$/.test(expr))
      nth = node("AnPlusB", { a: null, b: expr.replace(/^\+/, "") });
    else {
      const m = /^([+-]?\d*)n([+-]\d+)?$/.exec(expr);
      if (!m) fail();
      const a = m[1].replace(/^\+/, "");
      nth = node("AnPlusB", {
        a: a === "-" ? "-1" : a || "1",
        b: m[2]?.replace(/^\+/, "") ?? null,
      });
    }
    return node("Nth", {
      nth,
      selector: of < 0 ? null : selectors(parts.slice(of + 1)),
    });
  }
  function pseudo(t, element) {
    const type = element ? "PseudoElementSelector" : "PseudoClassSelector";
    if (t?.kind !== "function-token")
      return node(type, { name: identifier(t), children: null });
    const name = t.text.slice(0, -1),
      id = name.toLowerCase();
    let children;
    if (/^(is|not|where|has|matches|-webkit-any|-moz-any)$/.test(id))
      children = [selectors(t.parts)];
    else if (/^nth-(last-)?(child|of-type)$/.test(id))
      children = [nth(t.parts)];
    else if (/^(host|host-context|slotted)$/.test(id))
      children = [selector(t.parts)];
    else if (/^(dir|lang)$/.test(id)) children = components(t.parts);
    else children = [literal("Raw", raw(t.parts))];
    return node(type, { name, children: List.from(children) });
  }
  function selector(parts) {
    const items = new List();
    let gap = false;
    for (let i = 0; i < parts.length; i++) {
      const t = parts[i],
        x = t.text;
      if (space(t)) {
        gap = true;
        continue;
      }
      if (x === ">" || x === "+" || x === "~") {
        items.push(named("Combinator", x));
        gap = false;
        continue;
      }
      if (gap && items.length && items.last.type !== "Combinator")
        items.push(named("Combinator", " "));
      gap = false;
      if (x === ".") items.push(named("ClassSelector", identifier(parts[++i])));
      else if (t.kind === "hash-token")
        items.push(named("IdSelector", x.slice(1)));
      else if (x === "[") items.push(attr(t));
      else if (x === ":") {
        const element = parts[i + 1]?.text === ":";
        if (element) i++;
        items.push(pseudo(parts[++i], element));
      } else if (x === "&") items.push(node("NestingSelector", {}));
      else if (x === "*" || x === "|" || t.kind === "ident-token") {
        let name = x;
        if (x === "|" || parts[i + 1]?.text === "|") {
          if (x !== "|") {
            i++;
            name += "|";
          }
          const end = parts[++i];
          name += end?.text === "*" ? "*" : identifier(end);
        }
        items.push(named("TypeSelector", name));
      } else fail("Selector is expected");
    }
    if (!items.length || items.last.type === "Combinator")
      fail("Selector is expected");
    return box("Selector", items);
  }
  function selectors(parts) {
    return box("SelectorList", split(parts, ",").map(selector));
  }
  function declaration(parts) {
    const colon = parts.findIndex((t) => t.text === ":");
    if (colon < 0) fail("Colon is expected");
    const keys = compact(parts.slice(0, colon));
    if (keys.length !== 1) fail();
    const property = identifier(keys[0]);
    let body = parts.slice(colon + 1);
    const bang = body.findLastIndex((t) => t.text === "!");
    let important = false;
    if (bang >= 0) {
      const after = compact(body.slice(bang + 1));
      if (after.length !== 1 || !/^important$/i.test(after[0].text)) fail();
      important = true;
      body = body.slice(0, bang);
    }
    const v =
      property.startsWith("--") && !opts.parseCustomProperty
        ? literal("Raw", raw(body))
        : opts.parseValue === false
          ? literal("Raw", raw(body).trim())
          : value(body);
    return node("Declaration", { property, important, value: v });
  }
  function block(parts, type) {
    const children = new List();
    let last = 0;
    for (let i = 0; i <= parts.length; i++) {
      const part = parts[i];
      if (part && part.text !== ";" && part.text !== "{") continue;
      const header = parts.slice(last, i);
      last = i + 1;
      const words = compact(header);
      if (!words.length) continue;
      try {
        if (words[0].kind === "at-keyword-token") {
          const name = words[0].text.slice(1),
            prelude = raw(header)
              .trim()
              .slice(name.length + 1)
              .trim();
          children.push(
            node("Atrule", {
              name,
              prelude: prelude ? literal("Raw", prelude) : null,
              block: part?.parts ? block(part.parts, "Block") : null,
            }),
          );
        } else if (part?.parts) {
          children.push(
            node("Rule", {
              prelude: selectors(header),
              block: block(part.parts, "Block"),
            }),
          );
        } else if (type === "StyleSheet") fail();
        else children.push(declaration(header));
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        const fallback = literal("Raw", raw(header).trim());
        opts.onParseError?.(error, fallback);
        children.push(fallback);
      }
    }
    return box(type, children);
  }
  switch (opts.context ?? "stylesheet") {
    case "value":
      return value(tokens);
    case "selectorList":
      return selectors(tokens);
    case "selector":
      return selector(tokens);
    case "declaration":
      return declaration(tokens);
    case "declarationList":
      return block(tokens, "DeclarationList");
    case "block":
      return block(tokens, "Block");
    case "stylesheet":
      return block(tokens, "StyleSheet");
    case "rule": {
      const rules = block(tokens, "StyleSheet").children;
      if (rules.length !== 1 || rules.first.type !== "Rule") fail();
      return rules.first;
    }
    default:
      throw new TypeError("Unsupported CSS context " + opts.context);
  }
}

// Keep adjacent tokens distinct, including signed numbers and functions.
function separate(previous, type, first) {
  if (
    first === "+" ||
    type === "Operator" ||
    type === "String" ||
    type === "Raw"
  )
    return false;
  switch (previous) {
    case "Number":
      return first !== "-" && type !== "Hash" && type !== "Parentheses";
    case "Percentage":
      return (
        first === "-" ||
        type === "Function" ||
        type === "Dimension" ||
        type === "Percentage"
      );
    case "Function":
    case "Parentheses":
      return first === "-" || !["Number", "Url", "Parentheses"].includes(type);
    case "Identifier":
      return true;
    case "Hash":
    case "Dimension":
      return type !== "Parentheses";
    default:
      return false;
  }
}
function sequence(items) {
  let text = "",
    previous;
  for (const item of items) {
    const s = generate(item);
    if (separate(previous, item.type, s[0])) text += " ";
    text += s;
    previous = item.type;
  }
  return text;
}
function join(items, separator = "") {
  let text = "";
  for (let i = 0; i < items.length; i++)
    text += (i ? separator : "") + generate(items[i]);
  return text;
}
function generate(n) {
  const { type, name, value, children } = n;
  switch (type) {
    case "TypeSelector":
    case "Identifier":
    case "Combinator":
      return name;
    case "IdSelector":
      return "#" + name;
    case "ClassSelector":
      return "." + name;
    case "NestingSelector":
      return "&";
    case "SelectorList":
      return join(children, ",");
    case "Selector":
      return join(children);
    case "AttributeSelector":
      return (
        "[" +
        generate(name) +
        (n.matcher ? n.matcher + generate(value) : "") +
        (n.flags ? (value.type === "String" ? "" : " ") + n.flags : "") +
        "]"
      );
    case "PseudoClassSelector":
    case "PseudoElementSelector":
      return (
        (type === "PseudoElementSelector" ? "::" : ":") +
        name +
        (children ? "(" + join(children) + ")" : "")
      );
    case "Nth":
      return (
        generate(n.nth) +
        (n.selector ? " of" + generate(n.selector).replace(/^(\w)/, " $1") : "")
      );
    case "AnPlusB":
      return n.a === null
        ? n.b
        : (n.a === "1" ? "" : n.a === "-1" ? "-" : n.a) +
            "n" +
            (n.b === null ? "" : (n.b.startsWith("-") ? "" : "+") + n.b);
    case "String":
      return '"' + value.replace(/["\\]/g, "\\$&").replace(/\n/g, "\\a ") + '"';
    case "Url":
      return "url(" + value.replace(/[\s()'"\\]/g, "\\$&") + ")";
    case "Number":
    case "Operator":
    case "Raw":
      return value;
    case "Hash":
      return "#" + value;
    case "Percentage":
      return value + "%";
    case "Dimension":
      return value + n.unit;
    case "Value":
      return sequence(children);
    case "Brackets":
      return "[" + sequence(children) + "]";
    case "Parentheses":
    case "Function":
      return (name || "") + "(" + sequence(children) + ")";
    case "Declaration":
      return (
        n.property + ":" + generate(value) + (n.important ? "!important" : "")
      );
    case "Rule":
      return generate(n.prelude) + generate(n.block);
    case "Atrule":
      return (
        "@" +
        name +
        (n.prelude ? " " + generate(n.prelude) : "") +
        (n.block ? generate(n.block) : ";")
      );
    case "StyleSheet":
      return join(children);
    case "DeclarationList":
    case "Block": {
      let out = "";
      for (const item of children) {
        if (out && !/[};]$/.test(out)) out += ";";
        out += generate(item);
      }
      return type === "Block" ? "{" + out + "}" : out;
    }
    default:
      throw new TypeError("Unknown CSS node " + type);
  }
}
function walk(root, opts) {
  const { enter, leave, visit, reverse } =
    typeof opts === "function" ? { enter: opts } : opts;
  const state = { break: walk.break, skip: walk.skip, root };
  function descend(n, index = null, parent = null) {
    const call = !visit || visit === n.type;
    if (call && enter) {
      const action = enter.call(state, n, index, parent);
      if (action === walk.break) return true;
      if (action === walk.skip) return false;
    }
    for (const key of Object.keys(n)) {
      const x = n[key];
      if (x?.type) {
        if (descend(x)) return true;
      } else if (Array.isArray(x))
        for (let j = 0; j < x.length; j++) {
          const i = reverse ? x.length - 1 - j : j;
          if (descend(x[i], i, x)) return true;
        }
    }
    return call && leave?.call(state, n, index, parent) === walk.break;
  }
  descend(root);
}
walk.break = Symbol("break");
walk.skip = Symbol("skip");
function find(root, test) {
  let result = null;
  walk(root, function (...args) {
    if (test.apply(this, args)) {
      result = args[0];
      return walk.break;
    }
  });
  return result;
}
function findAll(root, test) {
  const results = [];
  walk(root, function (...args) {
    if (test.apply(this, args)) results.push(args[0]);
  });
  return results;
}
function clone(x) {
  if (Array.isArray(x)) return x.map(clone);
  if (!x || typeof x !== "object") return x;
  const copy = {};
  for (const k of Object.keys(x)) copy[k] = clone(x[k]);
  return copy;
}
function convert(root, kind) {
  walk(root, (n) => {
    if (n.children) n.children = kind.from(n.children);
  });
  return root;
}
module.exports = {
  List,
  parse,
  generate,
  clone,
  walk,
  find,
  findAll,
  toPlainObject: (n) => convert(n, Array),
  fromPlainObject: (n) => convert(n, List),
};
