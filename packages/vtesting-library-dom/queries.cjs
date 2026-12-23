"use strict";
const { elementRoles } = require("varia-query");
const {
  computeAccessibleName,
  computeAccessibleDescription,
  isInaccessible,
  isSubtreeInaccessible,
} = require("vdom-accessibility-api");

// Index the shared HTML semantics once. Selection still reads the live DOM
// every time, including changed input types, labels and hidden ancestors.
const semantics = new Map(),
  tags = new Map();
for (const [element, roles] of elementRoles) {
  const tag = element.name;
  if (!semantics.has(tag)) semantics.set(tag, []);
  const attrs = element.attributes || [];
  semantics.get(tag).push({ attrs, role: roles[0] });
  for (const role of roles) {
    if (!tags.has(role)) tags.set(role, new Set(["[role]"]));
    tags.get(role).add(tag);
  }
}
for (const list of semantics.values())
  list.sort((a, b) => b.attrs.length - a.attrs.length);
function accepts(el, a) {
  const name = a.name;
  const raw = el.getAttribute(name);
  if (a.value !== undefined)
    return (
      (el.localName === "input" && name === "type" ? el.type : raw) === a.value
    );
  if (a.constraints?.includes("undefined")) return raw === null;
  if (a.constraints?.includes("set")) return !!raw;
  if (a.constraints?.includes(">1")) return raw !== null;
  return raw !== null;
}
function roleOf(el) {
  const declared = el.getAttribute("role");
  if (declared != null) return declared.trim().split(/\s+/)[0];
  const facts = semantics.get(el.localName);
  if (!facts) return null;
  for (const item of facts)
    if (item.attrs.every((a) => accepts(el, a))) return item.role;
  return null;
}
function getNodeText(el) {
  if (
    el.localName === "input" &&
    ["submit", "button", "reset"].includes(el.type)
  )
    return el.value;
  let text = "";
  for (let child = el.firstChild; child; child = child.nextSibling)
    if (child.nodeType === 3) text += child.nodeValue;
  return text;
}
function getDefaultNormalizer({ trim = true, collapseWhitespace = true } = {}) {
  return (input) => {
    let value = trim ? input.trim() : input;
    return collapseWhitespace ? value.replace(/\s+/g, " ") : value;
  };
}
function matcher(query, opts = {}, accessible = false) {
  if (query == null) throw new TypeError("A matcher is required");
  if (
    opts.normalizer &&
    (opts.trim !== undefined || opts.collapseWhitespace !== undefined)
  )
    throw new Error("Use a single text normalizer");
  const transform = accessible
    ? (s) => s
    : (opts.normalizer ?? getDefaultNormalizer(opts));
  return (text, el) => {
    if (text == null) return false;
    const value = transform(text);
    if (typeof query === "function") return !!query(value, el);
    if (typeof query.test === "function") {
      const saved = query.lastIndex;
      if (query.global || query.sticky) query.lastIndex = 0;
      try {
        return query.test(value);
      } finally {
        if (query.global || query.sticky) query.lastIndex = saved;
      }
    }
    return opts.exact === false
      ? value.toLowerCase().includes(String(query).toLowerCase())
      : value === String(query);
  };
}
function boolean(el, key) {
  if (key === "selected" && el.localName === "option") return el.selected;
  if (key === "checked" && "checked" in el)
    return el.indeterminate ? undefined : el.checked;
  const attr = el.getAttribute("aria-" + key);
  if (attr === "true" || attr === "false") return attr === "true";
  if (key === "current") return attr || false;
  if (key === "busy") return false;
}
function state(el, opts) {
  if (
    opts.level != null &&
    (Number(el.getAttribute("aria-level")) || Number(el.localName.slice(1))) !==
      opts.level
  )
    return false;
  for (const key of [
    "selected",
    "checked",
    "pressed",
    "expanded",
    "busy",
    "current",
  ])
    if (opts[key] !== undefined && boolean(el, key) !== opts[key]) return false;
  if (opts.value) {
    for (const key of ["now", "min", "max"])
      if (opts.value[key] !== undefined) {
        const attr = el.getAttribute("aria-value" + key);
        if (attr === null || Number(attr) !== opts.value[key]) return false;
      }
    if (
      opts.value.text !== undefined &&
      !matcher(opts.value.text, {}, true)(el.getAttribute("aria-valuetext"), el)
    )
      return false;
  }
  return true;
}
function visibility() {
  const styles = new WeakMap(),
    excluded = new WeakMap();
  const getComputedStyle = (node, pseudo) => {
    if (pseudo)
      return node.ownerDocument.defaultView.getComputedStyle(node, pseudo);
    if (!styles.has(node))
      styles.set(node, node.ownerDocument.defaultView.getComputedStyle(node));
    return styles.get(node);
  };
  return {
    getComputedStyle,
    isSubtreeInaccessible(node) {
      if (!excluded.has(node))
        excluded.set(node, isSubtreeInaccessible(node, { getComputedStyle }));
      return excluded.get(node);
    },
  };
}
function byRole(root, role, opts, config) {
  if (opts.level != null && role !== "heading")
    throw new Error("Level is only supported on role heading");
  const name = opts.name === undefined ? null : matcher(opts.name, {}, true);
  const desc =
    opts.description === undefined ? null : matcher(opts.description, {}, true);
  const hidden = opts.hidden ?? config.defaultHidden;
  const cache = visibility();
  cache.computedStyleSupportsPseudoElements =
    !!config.computedStyleSupportsPseudoElements;
  const fixed = tags.get(role);
  const selector = /^[a-z][a-z0-9-]*$/.test(role)
    ? '[role~="' + role + '"]'
    : "[role]";
  const candidates = root.querySelectorAll(
    fixed ? [selector, ...Array.from(fixed).slice(1)].join(",") : selector,
  );
  return Array.from(candidates).filter((el) => {
    if (
      roleOf(el) !== role &&
      !(
        opts.queryFallbacks &&
        el.getAttribute("role")?.split(/\s+/).includes(role)
      )
    )
      return false;
    if (!state(el, opts)) return false;
    if (name && !name(computeAccessibleName(el, cache), el)) return false;
    if (desc && !desc(computeAccessibleDescription(el, cache), el))
      return false;
    return hidden || !isInaccessible(el, cache);
  });
}
function labelText(node) {
  if (node.nodeType === 3) return node.nodeValue;
  if (
    node.nodeType !== 1 ||
    node.matches("button,input,meter,output,progress,select,textarea")
  )
    return "";
  return Array.from(node.childNodes, labelText).join("");
}
function labels(el, native) {
  const refs = el.getAttribute("aria-labelledby")?.trim();
  if (refs)
    return refs
      .split(/\s+/)
      .map((id) => el.getRootNode().getElementById(id))
      .filter(Boolean)
      .map((n) => n.textContent);
  return native.get(el) || [];
}
function byLabel(root, query, opts) {
  const match = matcher(query, opts);
  const nodes = root.querySelectorAll(
    "input,button,meter,output,progress,select,textarea,[aria-labelledby],[aria-label]",
  );
  const results = new Set();
  const native = new Map();
  for (const label of root.getRootNode().querySelectorAll("label")) {
    const control = label.control;
    if (!control) continue;
    if (!native.has(control)) native.set(control, []);
    native.get(control).push(labelText(label));
  }
  for (const node of nodes) {
    const texts = labels(node, native).filter(Boolean);
    if (
      texts.length &&
      (match(texts.join(" "), node) ||
        texts.some(
          (s, i) =>
            match(s, node) ||
            (texts.length > 2 &&
              match(texts.filter((_, j) => j !== i).join(" "), node)),
        ))
    )
      results.add(node);
  }
  for (const node of nodes)
    if (match(node.getAttribute("aria-label"), node)) results.add(node);
  return [...results].filter(
    (node) => !opts.selector || node.matches(opts.selector),
  );
}
function read(root, kind, query, opts, config) {
  if (!root?.querySelectorAll) throw new TypeError("Expected a DOM container");
  if (kind === "Role") return byRole(root, query, opts, config);
  if (kind === "LabelText") return byLabel(root, query, opts);
  const match = matcher(query, opts);
  if (kind === "Text") {
    const selector = opts.selector || "*",
      ignore = opts.ignore === undefined ? config.defaultIgnore : opts.ignore;
    const matches = [];
    function visit(el) {
      if (
        ignore === "script, style"
          ? el.localName === "script" || el.localName === "style"
          : ignore && el.matches(ignore)
      )
        return;
      if (match(getNodeText(el), el)) matches.push(el);
    }
    if (root.matches?.(selector)) visit(root);
    for (const el of root.querySelectorAll(selector)) visit(el);
    return matches;
  }
  if (kind === "DisplayValue")
    return Array.from(root.querySelectorAll("input,textarea,select")).filter(
      (el) =>
        el.localName === "select"
          ? Array.from(el.selectedOptions).some((o) => match(getNodeText(o), o))
          : match(el.value, el),
    );
  if (kind === "Title")
    return Array.from(root.querySelectorAll("[title],svg > title")).filter(
      (el) =>
        match(el.getAttribute("title"), el) ||
        (el.localName === "title" && match(getNodeText(el), el)),
    );
  const attr =
    kind === "TestId"
      ? config.testIdAttribute
      : kind === "AltText"
        ? "alt"
        : "placeholder";
  const candidates = root.querySelectorAll(
    /^[a-zA-Z_][\w-]*$/.test(attr) ? "[" + attr + "]" : "*",
  );
  return Array.from(candidates).filter(
    (el) =>
      (kind !== "AltText" || /^(?:img|input|area)$|-/.test(el.localName)) &&
      match(el.getAttribute(attr), el),
  );
}
function getRoles(root, { hidden = false } = {}) {
  const result = {},
    cache = visibility();
  for (const el of [root, ...root.querySelectorAll("*")]) {
    if (el.nodeType !== 1 || (!hidden && isInaccessible(el, cache))) continue;
    const role = roleOf(el);
    if (!role) continue;
    if (!Object.hasOwn(result, role))
      Object.defineProperty(result, role, { value: [], enumerable: true });
    result[role].push(el);
  }
  return result;
}
module.exports = {
  read,
  getNodeText,
  getDefaultNormalizer,
  getRoles,
  isInaccessible,
};
