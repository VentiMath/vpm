"use strict";
const { NAME_RE, isChar } = require("vxmlchars/xml/1.0/ed5");

function xmlName(name) {
  if (typeof name !== "string" || !NAME_RE.test(name))
    throw new TypeError("Invalid XML name");
  return name;
}
function characters(input, replacement) {
  const value = String(input);
  // Leave ordinary strings alone and only allocate a replacement on error.
  let start = 0,
    result = "";
  for (let index = 0; index < value.length; index++) {
    const cp = value.codePointAt(index);
    if (!isChar(cp)) {
      if (replacement === undefined)
        throw new TypeError("Invalid XML character at offset " + index);
      result += value.slice(start, index) + replacement;
      start = index + 1;
    }
    if (cp > 0xffff) index++;
  }
  return start ? result + value.slice(start) : value;
}
const entities = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "\t": "&#x9;",
  "\n": "&#xA;",
  "\r": "&#xD;",
};
function escapeChar(char) {
  return entities[char];
}
function declaration(version = "1.0", encoding, standalone) {
  if (version !== "1.0") throw new TypeError("Expected XML 1.0");
  let result = '<?xml version="1.0"';
  if (encoding != null) {
    if (!/^[A-Za-z][A-Za-z0-9._-]*$/.test(encoding))
      throw new TypeError("Invalid XML encoding");
    result += ' encoding="' + encoding + '"';
  }
  if (standalone != null)
    result += standalone ? ' standalone="yes"' : ' standalone="no"';
  return result + "?>";
}
function doctype(name, pub, sys) {
  if (sys == null) {
    sys = pub;
    pub = null;
  }
  if (typeof sys !== "string" || /["<>]/.test(sys))
    throw new TypeError("Invalid system identifier");
  let mode = "SYSTEM";
  if (pub != null) {
    if (!/^[\x20\r\na-zA-Z0-9'()+,./:=?;!*#@$_%-]*$/.test(pub))
      throw new TypeError("Invalid public identifier");
    mode = 'PUBLIC "' + pub + '"';
  }
  return "<!DOCTYPE " + name + " " + mode + ' "' + characters(sys) + '">';
}

// The plist formatting hook delegates to _element with a temporary allowEmpty
// setting. Capture that choice at delegation time, before the hook restores it.
function stringWriter(options = {}) {
  const hook = options.writer?.element;
  const adapter = {
    _element(_node, format) {
      return !!format.allowEmpty;
    },
  };
  return {
    explicitClose(node, format, depth) {
      if (!hook) return !!format.allowEmpty;
      const value = hook.call(adapter, node, format, depth);
      if (typeof value !== "boolean")
        throw new TypeError("Expected a delegating element formatter");
      return value;
    },
  };
}

class Element {
  constructor(name, doc, parent) {
    this.name = xmlName(name);
    this.doc = doc;
    this.parent = parent;
    this.attrs = null;
    this.content = [];
  }
  att(name, value) {
    if (name && typeof name === "object") {
      for (const key of Object.keys(name)) this.att(key, name[key]);
      return this;
    }
    xmlName(name);
    if (value == null) throw new TypeError("Missing XML attribute value");
    const text = characters(value, this.doc.replacement);
    (this.attrs ??= new Map()).set(
      name,
      text.replace(/[&<"\t\n\r]/g, escapeChar),
    );
    return this;
  }
  ele(name, value, text) {
    const child = new Element(name, this.doc, this);
    if (value && typeof value === "object") child.att(value);
    else if (value != null) child.txt(value);
    if (text != null) child.txt(text);
    this.content.push(child);
    return child;
  }
  txt(value) {
    if (value == null) throw new TypeError("Missing XML text");
    this.content.push(
      characters(value, this.doc.replacement).replace(/[&<>\r]/g, escapeChar),
    );
    return this;
  }
  raw(value) {
    if (value == null) throw new TypeError("Missing XML fragment");
    this.content.push(characters(value, this.doc.replacement));
    return this;
  }
  up() {
    if (!this.parent) throw new RangeError("Already at XML root");
    return this.parent;
  }
  dec(version, encoding, standalone) {
    this.doc.header = declaration(version, encoding, standalone);
    return this.doc.root;
  }
  dtd(pub, sys) {
    this.doc.type = doctype(this.doc.root.name, pub, sys);
    return this.doc.root;
  }
  end(options = {}) {
    return serialize(this.doc, options);
  }
}

function create(name, ...settings) {
  const opts = Object.assign({}, ...settings);
  const doc = {
    header: opts.headless
      ? ""
      : declaration(opts.version, opts.encoding, opts.standalone),
    type: "",
    writer: opts.writer,
    replacement:
      opts.invalidCharReplacement === undefined
        ? undefined
        : characters(opts.invalidCharReplacement),
  };
  doc.root = new Element(name, doc, null);
  if (!opts.headless && (opts.sysID != null || opts.pubID != null))
    doc.root.dtd(opts.pubID, opts.sysID);
  return doc.root;
}

function serialize(doc, settings) {
  const format = { ...settings };
  const indent = format.pretty ? (format.indent ?? "  ") : "";
  const separator = format.pretty ? (format.newline ?? "\n") : "";
  const base = format.pretty ? (format.offset ?? 0) : 0;
  const parts = [];
  function line(depth) {
    if (separator && parts.length) parts.push(separator);
    if (indent) parts.push(indent.repeat(base + depth));
  }
  for (const header of [doc.header, doc.type]) {
    if (header) {
      line(0);
      parts.push(header);
    }
  }
  // Each open parent stores only its next child index. A large sibling list
  // costs one frame and deeply nested compact documents need no recursion.
  const stack = [{ node: doc.root, index: -1 }];
  while (stack.length) {
    const depth = stack.length - 1,
      frame = stack[depth],
      node = frame.node,
      items = node.content;
    if (frame.index === -1) {
      line(depth);
      const explicit = doc.writer
        ? doc.writer.explicitClose(node, format, depth)
        : format.allowEmpty;
      parts.push("<", node.name);
      if (node.attrs)
        for (const [key, value] of node.attrs)
          parts.push(" ", key, '="', value, '"');
      if (
        items.length === 0 ||
        (items.length === 1 && typeof items[0] === "string")
      ) {
        const value = items[0] ?? "";
        if (value || explicit) parts.push(">", value, "</", node.name, ">");
        else parts.push("/>");
        stack.pop();
        continue;
      }
      parts.push(">");
      frame.index = 0;
    }
    if (frame.index === items.length) {
      line(depth);
      parts.push("</", node.name, ">");
      stack.pop();
    } else {
      const item = items[frame.index++];
      if (typeof item === "string") {
        line(depth + 1);
        parts.push(item);
      } else stack.push({ node: item, index: -1 });
    }
  }
  return parts.join("");
}
module.exports = { create, stringWriter };
