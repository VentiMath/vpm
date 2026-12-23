"use strict";
const { parse } = require("vcss-tree");
const html = "http://www.w3.org/1999/xhtml";
const asciiLower = (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
const unescapeName = (name) =>
  name.includes("\\")
    ? name.replace(
        /\\([0-9a-f]{1,6})(?:\r\n|[\t\n\r\f ])?|\\([^\r\n\f])/gi,
        (_, hex, escaped) => {
          if (!hex) return escaped;
          const n = parseInt(hex, 16);
          return n === 0 || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)
            ? "\ufffd"
            : String.fromCodePoint(n);
        },
      )
    : name;
const sameKind = (a, b) =>
  a.localName === b.localName && a.namespaceURI === b.namespaceURI;
const htmlElement = (el) =>
  el.namespaceURI === html && el.ownerDocument?.contentType === "text/html";
function wordMatch(val, word) {
  if (!val) return false;
  if (val === word) return true;
  if (val.length <= word.length) return false;
  for (let from = 0; ; ) {
    const pos = val.indexOf(word, from);
    if (pos < 0) return false;
    const end = pos + word.length;
    if (
      (pos === 0 || /[\t\n\r\f ]/.test(val[pos - 1])) &&
      (end === val.length || /[\t\n\r\f ]/.test(val[end]))
    )
      return true;
    from = pos + 1;
  }
}
function syntax(message) {
  throw new SyntaxError(message);
}
function attribute(part) {
  const name = unescapeName(part.name.name);
  if (name.includes("|")) syntax("Unsupported attribute namespace");
  const op = part.matcher,
    flags = part.flags?.toLowerCase();
  if (!op) return (el) => el.hasAttribute(name);
  if (flags && !/^[is]$/.test(flags)) syntax("Invalid attribute flag");
  const value =
    part.value.type === "String"
      ? part.value.value
      : unescapeName(part.value.name);
  if (
    (op === "~=" && /[\t\n\f\r ]/.test(value)) ||
    (!value && op !== "=" && op !== "|=")
  )
    return () => false;
  const fold = flags === "i",
    defaultFold =
      !flags &&
      /^(type|dir|align|autocomplete|method|target|lang|rel)$/i.test(name);
  const lower = fold || defaultFold ? asciiLower(value) : value;
  return (el) => {
    let text = el.getAttribute(name);
    if (text === null) return false;
    let expected = value;
    if (fold || (defaultFold && htmlElement(el))) {
      text = asciiLower(text);
      expected = lower;
    }
    switch (op) {
      case "=":
        return text === expected;
      case "~=":
        return wordMatch(text, expected);
      case "|=":
        return text === expected || text.startsWith(expected + "-");
      case "^=":
        return text.startsWith(expected);
      case "$=":
        return text.endsWith(expected);
      case "*=":
        return text.includes(expected);
    }
    return false;
  };
}
function positional(name, expr, resolve) {
  const reverse = name.includes("last"),
    byType = name.endsWith("of-type");
  const prev = reverse ? "nextElementSibling" : "previousElementSibling";
  const filter = expr?.selector ? list(expr.selector, resolve) : null;
  const term = expr?.nth;
  const a = term?.type === "Identifier" ? 2 : Number(term?.a ?? 0);
  const b =
    term?.type === "Identifier"
      ? term.name === "odd"
        ? 1
        : 0
      : Number(term?.b ?? 1);
  return (el, scope) => {
    if (filter && !filter(el, scope)) return false;
    let i = 1;
    for (let at = el[prev]; at; at = at[prev]) {
      if ((byType && !sameKind(el, at)) || (filter && !filter(at, scope)))
        continue;
      i++;
      if (a <= 0 && i > b) return false;
    }
    return a === 0 ? i === b : (i - b) % a === 0 && (i - b) / a >= 0;
  };
}
function disabled(el) {
  if (el.disabled) return true;
  if (el.localName === "option")
    return (
      el.parentElement?.localName === "optgroup" && el.parentElement.disabled
    );
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (p.localName !== "fieldset" || !p.disabled) continue;
    let legend = p.firstElementChild;
    while (legend && legend.localName !== "legend")
      legend = legend.nextElementSibling;
    if (!legend?.contains(el)) return true;
  }
  return false;
}
function pseudo(part, resolve) {
  const key = unescapeName(part.name).toLowerCase();
  const arg = part.children?.[0];
  const handler = resolve?.(key, part);
  if (handler) return handler;
  if (arg) {
    if (key === "is" || key === "where" || key === "matches")
      return list(arg, resolve, key !== "matches");
    if (key === "not") {
      const accept = list(arg, resolve);
      return (el, scope) => !accept(el, scope);
    }
    if (key === "has") return relative(arg, resolve);
    if (arg.type === "Nth") return positional(key, arg, resolve);
    syntax("Unsupported functional selector :" + key);
  }
  switch (key) {
    case "scope":
      return (el, scope) => el === scope;
    case "root":
      return (el) => el === el.ownerDocument.documentElement;
    case "empty":
      return (el) => {
        for (let n = el.firstChild; n; n = n.nextSibling)
          if (
            n.nodeType === 1 ||
            ((n.nodeType === 3 || n.nodeType === 4) && n.data.length)
          )
            return false;
        return true;
      };
    case "first-child":
    case "first-of-type":
    case "last-child":
    case "last-of-type":
      return positional(key);
    case "only-child":
      return (el) => !el.previousElementSibling && !el.nextElementSibling;
    case "only-of-type": {
      const first = positional("first-of-type"),
        last = positional("last-of-type");
      return (el) => first(el) && last(el);
    }
    case "any-link":
    case "link":
      return (el) =>
        (el.localName === "a" || el.localName === "area") &&
        el.hasAttribute("href");
    case "focus":
      return (el) => el.ownerDocument.activeElement === el;
    case "focus-within":
      return (el) => el.contains(el.ownerDocument.activeElement);
    case "target":
      return (el) => !!el.id && el.ownerDocument.location?.hash === "#" + el.id;
    case "checked":
      return (el) =>
        el.localName === "option"
          ? el.selected === true
          : el.localName === "input" &&
            /^(checkbox|radio)$/.test(el.type) &&
            el.checked === true;
    case "enabled":
    case "disabled":
      return (el) =>
        /^(?:button|input|select|textarea|optgroup|option|fieldset)$/.test(
          el.localName,
        ) && !!disabled(el) === (key === "disabled");
    case "required":
    case "optional":
      return (el) =>
        /^(?:input|select|textarea)$/.test(el.localName) &&
        el.required === (key === "required");
    case "visited":
    case "before":
    case "after":
    case "first-line":
    case "first-letter":
      return () => false;
    default:
      syntax("Unsupported pseudo-class :" + key);
  }
}
function atom(part, resolve) {
  switch (part.type) {
    case "ClassSelector": {
      const key = unescapeName(part.name);
      return (el) => wordMatch(el.getAttribute("class"), key);
    }
    case "IdSelector": {
      const key = unescapeName(part.name);
      return (el) => el.id === key;
    }
    case "TypeSelector": {
      const tag = unescapeName(part.name);
      if (tag === "*") return () => true;
      if (tag.includes("|")) syntax("Unsupported element namespace");
      const lower = asciiLower(tag);
      if (lower === tag) return (el) => el.localName === tag;
      return (el) =>
        el.localName === tag || (htmlElement(el) && el.localName === lower);
    }
    case "PseudoClassSelector":
      return pseudo(part, resolve);
    case "PseudoElementSelector":
      return resolve?.("::" + part.name.toLowerCase(), part) ?? (() => false);
    case "AttributeSelector":
      return attribute(part);
    default:
      syntax("Unsupported selector");
  }
}
function compound(parts, resolve) {
  if (!parts.length) syntax("Missing selector");
  if (
    parts.length > 1 &&
    parts[0].type === "TypeSelector" &&
    parts[0].name === "*"
  )
    parts = parts.slice(1);
  const tests = parts.map((part) => atom(part, resolve));
  if (tests.length === 1) return tests[0];
  return (el, scope) => {
    for (const test of tests) if (!test(el, scope)) return false;
    return true;
  };
}
function chain(selector, allowLeading, resolve) {
  const steps = [];
  let block = [],
    relation = null;
  for (const part of selector.children) {
    if (part.type === "Combinator") {
      if (block.length)
        steps.push({ relation, match: compound(block, resolve) });
      else if (!allowLeading || relation) syntax("Unexpected combinator");
      relation = part.name;
      block = [];
    } else {
      if (block.length && part.type === "TypeSelector")
        syntax("Unexpected type selector");
      block.push(part);
    }
  }
  steps.push({ relation, match: compound(block, resolve) });
  if (steps.length > 128) syntax("Selector is too long");
  return steps;
}
// Candidates enter on the right. Backtrack across every eligible
// ancestor or sibling so a nearer partial match cannot hide a valid one.
function path(selector, resolve) {
  const steps = chain(selector, false, resolve);
  if (steps.length === 1) return steps[0].match;
  // With descendant steps only, the nearest matching ancestor has
  // all the same higher candidates as any more distant match.
  if (steps.every((step) => !step.relation || step.relation === " ")) {
    const right = steps.pop().match;
    return (el, scope) => {
      if (!right(el, scope)) return false;
      for (let i = steps.length - 1; i >= 0; i--) {
        const test = steps[i].match;
        do {
          el = el.parentElement;
          if (!el) return false;
        } while (!test(el, scope));
      }
      return true;
    };
  }
  // Several descendant or sibling steps can reach the same ancestor.
  // Remember failed prefixes only within the current match.
  const branching =
    steps.filter((s) => s.relation === " " || s.relation === "~").length > 1;
  function accept(el, scope, k, failed) {
    const step = steps[k];
    if (!step.match(el, scope)) return false;
    if (!k) return true;
    const sibling = step.relation === "+" || step.relation === "~";
    const single = step.relation === "+" || step.relation === ">";
    for (
      let node = sibling ? el.previousElementSibling : el.parentElement;
      node;
      node = sibling ? node.previousElementSibling : node.parentElement
    ) {
      if (failed) {
        const seen = (failed[k] ??= new Set());
        if (seen.has(node)) break;
        seen.add(node);
      }
      if (accept(node, scope, k - 1, failed)) return true;
      if (single) break;
    }
    return false;
  }
  return (el, scope) =>
    accept(el, scope, steps.length - 1, branching ? [] : null);
}
function list(selectors, resolve, forgiving = false) {
  const paths = selectors.children.map((branch) => {
    if (!forgiving) return path(branch, resolve);
    try {
      return path(branch, resolve);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      return () => false;
    }
  });
  // Cheap single-tag branches can satisfy a role query before reading
  // any attribute, without changing the order of matching elements.
  const tags = [],
    rest = [];
  for (let i = 0; i < paths.length; i++) {
    const items = selectors.children[i].children;
    if (items.length === 1 && items[0].type === "TypeSelector")
      tags.push(paths[i]);
    else rest.push(paths[i]);
  }
  const ordered = tags.concat(rest);

  if (paths.length === 1) return paths[0];
  return (el, scope) => {
    for (const test of ordered) if (test(el, scope)) return true;
    return false;
  };
}
function nextInTree(node, root) {
  if (node.firstElementChild) return node.firstElementChild;
  while (node && node !== root) {
    if (node.nextElementSibling) return node.nextElementSibling;
    node = node.parentNode;
  }
  return null;
}
// :has starts from its subject and follows the relative selector forwards.
function relative(selectors, resolve) {
  const paths = selectors.children.map((branch) =>
    chain(branch, true, resolve),
  );
  function step(root, scope, steps, i) {
    const { relation, match } = steps[i];
    const sibling = relation === "+" || relation === "~";
    for (
      let at = sibling ? root.nextElementSibling : root.firstElementChild;
      at;
      at =
        sibling || relation === ">"
          ? at.nextElementSibling
          : nextInTree(at, root)
    ) {
      if (
        match(at, scope) &&
        (i + 1 === steps.length || step(at, scope, steps, i + 1))
      )
        return true;
      if (relation === "+") break;
    }
    return false;
  }
  return (el) => paths.some((steps) => step(el, el, steps, 0));
}
function createEngine(environment) {
  const { document, DOMException: Exception = globalThis.DOMException } =
    environment;
  const settings = { LOGERRORS: true, VERBOSITY: true };
  const cache = new Map();
  function configure(options) {
    if (typeof options === "string") return settings[options];
    for (const name of ["LOGERRORS", "VERBOSITY"])
      if (typeof options?.[name] === "boolean") settings[name] = options[name];
    return true;
  }
  function plan(input) {
    const selector = String(input);
    let result = cache.get(selector);
    if (result) return result;
    try {
      const ast = parse(selector, { context: "selectorList" });
      const match = list(ast, environment.resolvePseudo);
      const nodes = ast.children.length === 1 ? ast.children[0].children : null;
      // Restrict the candidate set only when every match must carry
      // the class or tag in the rightmost compound. Lists keep tree order.
      let tag = null,
        cls = null;
      for (let i = (nodes?.length ?? 0) - 1; i >= 0; i--) {
        const node = nodes[i];
        if (node.type === "Combinator") break;
        if (node.type === "TypeSelector") {
          const value = unescapeName(node.name);
          if (value === asciiLower(value)) tag = value;
        }
        if (node.type === "ClassSelector") {
          const value = unescapeName(node.name);
          if (!/[\t\n\f\r ]/.test(value)) cls = value;
        }
      }
      result = {
        match,
        tag,
        cls,
        exact: nodes?.length === 1 && Boolean(tag || cls),
      };
    } catch (e) {
      if (!(e instanceof SyntaxError)) throw e;
      if (settings.VERBOSITY) throw new Exception(e.message, "SyntaxError");
      if (settings.LOGERRORS) environment.console?.error(e.message);
      return { match: () => false };
    }
    // Keep syntax only. Elements and result arrays never enter the cache.
    if (selector.length <= 2048) {
      if (cache.size >= 1024) cache.delete(cache.keys().next().value);
      cache.set(selector, result);
    }
    return result;
  }
  function match(input, el, callback) {
    const success = plan(input).match(el, el);
    if (success && callback) callback(el);
    return success;
  }
  function closest(input, el, callback) {
    const { match } = plan(input);
    for (let at = el; at; at = at.parentElement)
      if (match(at, el)) {
        if (callback) callback(at);
        return at;
      }
    return null;
  }
  function query(input, root, callback, one) {
    const { match, cls, tag, exact } = plan(input);
    const scope = root.nodeType === 9 ? root.documentElement : root;
    const hits = [];
    const names = cls && root.getElementsByClassName;
    const live = names
      ? root.getElementsByClassName(cls)
      : root.getElementsByTagName?.(tag || "*");
    if (live) {
      // A jsdom HTMLCollection may enumerate its backing tree for every
      // length read. Snapshot its length once, before any callbacks run.
      const count = live.length;
      const direct = exact && (names || tag);
      for (let i = 0; i < count; i++) {
        const el = live[i];
        if (!direct && !match(el, scope)) continue;
        if (one) {
          if (callback) callback(el);
          return el;
        }
        hits.push(el);
      }
    } else {
      for (let at = root.firstElementChild; at; at = nextInTree(at, root)) {
        if (!match(at, scope)) continue;
        if (one) {
          if (callback) callback(at);
          return at;
        }
        hits.push(at);
      }
    }
    if (callback)
      for (let i = 0; i < hits.length; i++)
        if (callback(hits[i]) === false) {
          hits.length = i + 1;
          break;
        }
    return one ? null : hits;
  }
  return {
    Version: "vasamuzakjp-nwsapi-2.3.9",
    configure,
    compile: (ast, resolve = environment.resolvePseudo) => list(ast, resolve),
    match,
    closest,
    select: (input, root = document, callback) =>
      query(input, root, callback, false),
    first: (input, root = document, callback) =>
      query(input, root, callback, true),
  };
}
module.exports = createEngine;
