"use strict";
const { CHAR, NAME_RE } = require("vxmlchars/xml/1.0/ed5");
const { NC_NAME_RE } = require("vxmlchars/xmlns/1.0/ed3");
const invalid = new RegExp("[^" + CHAR + "]", "u");
const HTML = "http://www.w3.org/1999/xhtml";
const XML = "http://www.w3.org/XML/1998/namespace";
const XMLNS = "http://www.w3.org/2000/xmlns/";
const emptyHTML = new Set(
  "area base basefont bgsound br col embed frame hr img input keygen link meta param source track wbr".split(
    " ",
  ),
);
const baseBindings = new Map([["xml", XML]]);
const escapes = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "\r": "&#xD;",
  "\n": "&#xA;",
  "\t": "&#x9;",
};
const substitute = (c) => escapes[c];
function text(s) {
  return /[&<>]/.test(s) ? s.replace(/[&<>]/g, substitute) : s;
}
function attr(s) {
  return /[&<>"\r\n\t]/.test(s) ? s.replace(/[&<>"\r\n\t]/g, substitute) : s;
}
function refuse(reason) {
  throw new Error("Failed to serialize XML: " + reason);
}
function validate(s) {
  if (invalid.test(s)) refuse("Invalid XML character");
}

function leaf(node, strict) {
  const s = node.data;
  switch (node.nodeType) {
    case 2:
      return "";
    case 3:
      if (strict) validate(s);
      return text(s);
    case 4:
      if (strict) {
        validate(s);
        if (s.includes("]]>")) refuse("Invalid CDATA");
      }
      return "<![CDATA[" + s + "]]>";
    case 7: {
      const target = node.target;
      if (strict) {
        validate(s);
        if (
          !NC_NAME_RE.test(target) ||
          /^xml$/i.test(target) ||
          s.includes("?>")
        )
          refuse("Invalid processing instruction");
      }
      return "<?" + target + " " + s + "?>";
    }
    case 8:
      if (strict) {
        validate(s);
        if (s.includes("--") || s.endsWith("-")) refuse("Invalid comment");
      }
      return "<!--" + s + "-->";
    case 10: {
      const { name, publicId: p, systemId: u } = node;
      if (strict) {
        if (
          !NAME_RE.test(name) ||
          /[^a-zA-Z0-9 \n\r\-()+,./:=?;!*#@$_%']/u.test(p)
        )
          refuse("Invalid document type");
        validate(u);
        if (u.includes('"') && u.includes("'"))
          refuse("Unquotable system identifier");
      }
      const quote = u.includes('"') ? "'" : '"';
      return (
        "<!DOCTYPE " +
        name +
        (p ? ' PUBLIC "' + p + '"' : u ? " SYSTEM" : "") +
        (u ? " " + quote + u + quote : "") +
        ">"
      );
    }
    default:
      throw new TypeError("Expected a DOM node");
  }
}

// Namespace declarations affect all attributes, even those that precede
// them. Each element copies the inherited bindings only on its first edit.
function element(node, scope, state) {
  const strict = state.strict;
  const local = node.localName,
    uri = node.namespaceURI;
  const html = uri === HTML;
  if (
    strict &&
    (!NC_NAME_RE.test(local) || node.prefix === "xmlns" || uri === XMLNS)
  )
    refuse("Invalid element name");
  const attrs = node.attributes;
  let bindings = scope.bindings,
    ownDefault,
    declared;
  function bind(key, value) {
    if (bindings === scope.bindings) bindings = new Map(bindings);
    bindings.set(key, value);
  }
  function preferred(namespace, preferred) {
    if (preferred && bindings.get(preferred) === namespace) return preferred;
    let choice;
    for (const [key, value] of bindings) if (value === namespace) choice = key;
    return choice;
  }
  function allocate() {
    let name;
    do {
      name = "ns" + state.next++;
    } while (bindings.has(name));
    return name;
  }
  const length = attrs.length;
  for (let i = 0; i < length; i++) {
    const a = attrs[i];
    if (a.namespaceURI !== XMLNS) continue;
    const key = a.prefix ? a.localName : "";
    const ns = a.value;
    if (strict) {
      validate(ns);
      if (
        ns === XMLNS ||
        key === "xmlns" ||
        (key === "xml") !== (ns === XML) ||
        (key && !ns)
      )
        refuse("Invalid namespace declaration");
    }
    if (!key) ownDefault = ns || null;
    else if (key !== "xml" && ns !== XML) {
      (declared ??= new Set()).add(key);
      bind(key, ns);
    }
  }

  let name = local,
    def = scope.def,
    extra = "",
    keepDefault = false;
  if (uri !== scope.def) {
    let prefix = uri ? preferred(uri, node.prefix) : null;
    if (!prefix && node.prefix && uri) {
      prefix = declared?.has(node.prefix) ? allocate() : node.prefix;
      if (strict) validate(uri);
      bind(prefix, uri);
      extra = " xmlns:" + prefix + '="' + attr(uri) + '"';
    }
    if (prefix) {
      name = prefix + ":" + local;
      if (ownDefault !== undefined && ownDefault !== def) {
        keepDefault = true;
        def = ownDefault;
      }
    } else {
      def = uri;
      keepDefault = ownDefault === uri;
      if (!keepDefault) {
        if (strict && uri) validate(uri);
        extra = ' xmlns="' + attr(uri || "") + '"';
      }
    }
  }

  let open = "<" + name + extra;
  for (let i = 0; i < length; i++) {
    const a = attrs[i],
      ns = a.namespaceURI,
      k = a.localName,
      v = a.value;
    if (strict) {
      if (!NC_NAME_RE.test(k) || (!ns && k === "xmlns"))
        refuse("Invalid attribute name");
      validate(v);
    }
    let printed = k;
    if (ns === XMLNS) {
      if (!a.prefix) {
        if (!keepDefault) continue;
      } else {
        if (v === XML || scope.bindings.get(k) === v) continue;
        printed = "xmlns:" + k;
      }
    } else if (ns) {
      let key = preferred(ns, a.prefix);
      if (!key) {
        key = allocate();
        if (strict) validate(ns);
        bind(key, ns);
        open += " xmlns:" + key + '="' + attr(ns) + '"';
      }
      printed = key + ":" + k;
    } else if (k === "xmlns" && (extra.startsWith(" xmlns=") || keepDefault)) {
      // HTML can expose a plain xmlns attribute in addition to the
      // declaration required for the element itself.
      continue;
    }
    open += " " + printed + '="' + attr(v) + '"';
  }
  const first = (html && local === "template" ? node.content : node).firstChild;
  if (!first) {
    if (!html) return { open: open + "/>" };
    if (emptyHTML.has(local)) return { open: open + " />" };
    return { open: open + "></" + name + ">" };
  }
  return {
    open: open + ">",
    first,
    close: "</" + name + ">",
    scope:
      bindings === scope.bindings && def === scope.def
        ? scope
        : { bindings, def },
  };
}

module.exports = function serialize(root, options) {
  if (!root || typeof root.nodeType !== "number")
    throw new TypeError("Expected a DOM node");
  const state = { strict: !!options?.requireWellFormed, next: 1 };
  const base = { bindings: baseBindings, def: null };
  // One frame per open ancestor, no recursion and no child array copies.
  const stack = [{ cursor: root, scope: base, close: "" }];
  let output = "";
  while (stack.length) {
    const frame = stack[stack.length - 1],
      node = frame.cursor;
    if (!node) {
      output += frame.close;
      stack.pop();
      continue;
    }
    frame.cursor = stack.length === 1 ? null : node.nextSibling;
    if (node.nodeType === 1) {
      const tag = element(node, frame.scope, state);
      output += tag.open;
      if (tag.first)
        stack.push({ cursor: tag.first, scope: tag.scope, close: tag.close });
    } else if (node.nodeType === 9 || node.nodeType === 11) {
      if (state.strict && node.nodeType === 9 && !node.documentElement)
        refuse("Document has no document element");
      if (node.firstChild)
        stack.push({ cursor: node.firstChild, scope: frame.scope, close: "" });
    } else output += leaf(node, state.strict);
  }
  return output;
};
