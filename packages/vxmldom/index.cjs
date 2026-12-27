"use strict";
const { SaxesParser } = require("vsaxes");

// Property lists walk childNodes by index. Only containers need a mutable
// list while parsing. Traversal below never recurses through the JS stack.
class Nodes extends Array {
  item(index) {
    return this[index] ?? null;
  }
}
const empty = Object.freeze(new Nodes());
function walk(root, visit) {
  let node = root.firstChild;
  while (node) {
    visit(node);
    if (node.firstChild) {
      node = node.firstChild;
      continue;
    }
    while (!node.nextSibling) {
      node = node.parentNode;
      if (node === root) return;
    }
    node = node.nextSibling;
  }
}
class Node {
  constructor(parent, nodeType, nodeName, value = null) {
    this.nodeType = nodeType;
    this.nodeName = nodeName;
    this.nodeValue = value;
    this.ownerDocument = parent
      ? parent.nodeType === 9
        ? parent
        : parent.ownerDocument
      : null;
    this.parentNode = parent;
    this.childNodes = nodeType === 1 || nodeType === 9 ? new Nodes() : empty;
    this.previousSibling = parent?.lastChild ?? null;
    this.nextSibling = null;
    if (this.previousSibling) this.previousSibling.nextSibling = this;
    if (parent) parent.childNodes.push(this);
  }
  get firstChild() {
    return this.childNodes[0] ?? null;
  }
  get lastChild() {
    return this.childNodes[this.childNodes.length - 1] ?? null;
  }
  hasChildNodes() {
    return this.childNodes.length !== 0;
  }
  get textContent() {
    if (this.nodeType !== 1) return this.nodeValue;
    let result = "";
    walk(this, (n) => {
      if (n.nodeType === 3 || n.nodeType === 4) result += n.nodeValue;
    });
    return result;
  }
}
class Container extends Node {
  getElementsByTagName(name) {
    const list = new Nodes();
    walk(this, (n) => {
      if (n.nodeType === 1 && (name === "*" || n.nodeName === name))
        list.push(n);
    });
    return list;
  }
}
class Element extends Container {
  constructor(parent, tag) {
    super(parent, 1, tag.name);
    this.tagName = tag.name;
    this.localName = tag.local;
    this.prefix = tag.prefix || null;
    this.namespaceURI = tag.uri || null;
    this._attrs = tag.attributes;
  }
  hasAttribute(name) {
    return Object.hasOwn(this._attrs, name);
  }
  getAttribute(name) {
    return this.hasAttribute(name) ? this._attrs[name].value : null;
  }
}
function dataNode(parent, type, name, value) {
  const node = new Node(parent, type, name, value);
  node.data = value;
  if (type === 7) node.target = name;
}
function doctype(doc, raw) {
  // Record the external identifier on the node. No DTD I/O or declarations.
  const parts =
    /^([a-zA-Z_:][\w.:-]*)(?:\s+(?:PUBLIC\s+("[^"]*"|'[^']*')\s+|SYSTEM\s+)("[^"]*"|'[^']*'))?$/.exec(
      raw.trim(),
    );
  if (!parts) throw new SyntaxError("Unsupported document type");
  const node = new Node(doc, 10, parts[1]);
  node.name = parts[1];
  node.publicId = parts[2] ?? "";
  node.systemId = parts[3] ?? "";
  doc.doctype = node;
}
function normalize(text) {
  return text.replace(/\r[\n\u0085]?|[\u0085\u2028\u2029]/g, "\n");
}
class DOMParser {
  constructor({ normalizeLineEndings = normalize } = {}) {
    if (typeof normalizeLineEndings !== "function")
      throw new TypeError("Expected a line normalizer");
    this.normalize = normalizeLineEndings;
  }
  parseFromString(source, mime = "application/xml") {
    if (typeof source !== "string") throw new TypeError("Expected XML text");
    if (mime !== "application/xml" && mime !== "text/xml")
      throw new TypeError("Only XML documents are supported");
    const text = this.normalize(source);
    if (typeof text !== "string")
      throw new TypeError("Expected normalized XML text");
    const doc = new Container(null, 9, "#document");
    doc.documentElement = null;
    doc.doctype = null;
    let parent = doc;
    const parser = new SaxesParser({ xmlns: true });
    parser.on("opentag", (tag) => {
      const element = new Element(parent, tag);
      if (parent === doc) doc.documentElement = element;
      parent = element;
    });
    parser.on("closetag", () => {
      parent = parent.parentNode;
    });
    parser.on("text", (value) => {
      if (parent !== doc || !doc.documentElement)
        dataNode(parent, 3, "#text", value);
    });
    parser.on("cdata", (value) => dataNode(parent, 4, "#cdata-section", value));
    parser.on("comment", (value) => dataNode(parent, 8, "#comment", value));
    parser.on("processinginstruction", ({ target, body }) =>
      dataNode(parent, 7, target, body),
    );
    parser.on("doctype", (value) => doctype(doc, value));
    parser.on("xmldecl", () => {
      const start = text.indexOf("<?xml") + 5;
      dataNode(
        doc,
        7,
        "xml",
        text.slice(start, text.indexOf("?>", start)).trim(),
      );
    });
    parser.write(text).close();
    return doc;
  }
}
module.exports = { DOMParser };
