"use strict";
const { escapeAttribute, escapeText } = require("ventities");
const HTML = "http://www.w3.org/1999/xhtml",
  SVG = "http://www.w3.org/2000/svg",
  MATH = "http://www.w3.org/1998/Math/MathML";
const words = (s) => new Set(s.split(" "));
const empty = words(
  "area base basefont bgsound br col embed frame hr img input keygen link meta param source track wbr",
);
const plain = words("style script xmp iframe noembed noframes plaintext");
function raw(tag, scripting) {
  return plain.has(tag) || (tag === "noscript" && scripting);
}
function insert(parent, node, before) {
  if (before) {
    const i = parent.childNodes.indexOf(before);
    if (i < 0) throw new Error("Missing reference node");
    parent.childNodes.splice(i, 0, node);
  } else parent.childNodes.push(node);
  node.parentNode = parent;
}
function text(parent, value, before) {
  const i = before
    ? parent.childNodes.indexOf(before)
    : parent.childNodes.length;
  const prev = parent.childNodes[i - 1];
  if (prev?.nodeName === "#text") prev.value += value;
  else insert(parent, { nodeName: "#text", value }, before);
}
const adapter = {
  createDocument: () => ({
    nodeName: "#document",
    mode: "no-quirks",
    childNodes: [],
  }),
  createDocumentFragment: () => ({
    nodeName: "#document-fragment",
    childNodes: [],
  }),
  createElement: (tagName, namespaceURI, attrs) => ({
    nodeName: tagName,
    tagName,
    namespaceURI,
    attrs,
    childNodes: [],
    parentNode: null,
  }),
  createCommentNode: (data) => ({
    nodeName: "#comment",
    data,
    parentNode: null,
  }),
  insertBefore: insert,
  appendChild: (p, n) => insert(p, n),
  insertText: (p, s) => text(p, s),
  insertTextBefore: text,
  adoptAttributes(node, attrs) {
    const seen = new Set(node.attrs.map((a) => a.name));
    for (const a of attrs) if (!seen.has(a.name)) node.attrs.push(a);
  },
  detachNode(n) {
    if (n.parentNode) {
      const list = n.parentNode.childNodes;
      list.splice(list.indexOf(n), 1);
      n.parentNode = null;
    }
  },
  setTemplateContent: (el, frag) => {
    el.content = frag;
  },
  getTemplateContent: (n) => n.content,
  setDocumentType: (doc, name, publicId, systemId) =>
    insert(doc, { nodeName: "#documentType", name, publicId, systemId }),
  setDocumentMode: (doc, mode) => {
    doc.mode = mode;
  },
  getDocumentMode: (doc) => doc.mode,
  getFirstChild: (n) => n.childNodes[0],
  getParentNode: (n) => n.parentNode,
  getChildNodes: (n) => n.childNodes,
  getAttrList: (n) => n.attrs,
  getTagName: (n) => n.tagName,
  getNamespaceURI: (n) => n.namespaceURI,
  getTextNodeContent: (n) => n.value,
  getCommentNodeContent: (n) => n.data,
  getDocumentTypeNodeName: (n) => n.name,
  getDocumentTypeNodePublicId: (n) => n.publicId,
  getDocumentTypeNodeSystemId: (n) => n.systemId,
  isTextNode: (n) => n.nodeName === "#text",
  isCommentNode: (n) => n.nodeName === "#comment",
  isDocumentTypeNode: (n) => n.nodeName === "#documentType",
  isElementNode: (n) => !!n.tagName,
  setNodeSourceCodeLocation(n, l) {
    n.sourceCodeLocation = l;
  },
  getNodeSourceCodeLocation: (n) => n.sourceCodeLocation,
  updateNodeSourceCodeLocation(n, l) {
    Object.assign(n.sourceCodeLocation, l);
  },
};
function serialize(root, options = {}, outer = false) {
  const a = options.treeAdapter ?? adapter;
  const literal = (n) =>
    n &&
    a.isElementNode(n) &&
    a.getNamespaceURI(n) === HTML &&
    raw(a.getTagName(n), options.scriptingEnabled !== false);
  const work = [];
  let out = "";
  function children(el) {
    const parent =
      a.isElementNode(el) &&
      a.getNamespaceURI(el) === HTML &&
      a.getTagName(el) === "template"
        ? a.getTemplateContent(el)
        : el;
    const list = a.getChildNodes(parent);
    for (let i = (list?.length ?? 0) - 1; i >= 0; i--) work.push(list[i]);
  }
  if (outer) work.push(root);
  else if (
    !a.isElementNode(root) ||
    a.getNamespaceURI(root) !== HTML ||
    !empty.has(a.getTagName(root))
  )
    children(root);
  while (work.length) {
    const n = work.pop();
    if (typeof n === "string") {
      out += n;
      continue;
    }
    if (a.isElementNode(n)) {
      const name = a.getTagName(n);
      out += "<" + name;
      for (const { name: key, value, prefix } of a.getAttrList(n)) {
        out +=
          " " +
          (prefix ? prefix + ":" : "") +
          key +
          '="' +
          escapeAttribute(value) +
          '"';
      }
      out += ">";
      if (a.getNamespaceURI(n) === HTML && empty.has(name)) continue;
      work.push("</" + name + ">");
      children(n);
    } else if (a.isTextNode(n)) {
      const value = a.getTextNodeContent(n);
      out += literal(a.getParentNode(n)) ? value : escapeText(value);
    } else if (a.isCommentNode(n))
      out += "<!--" + a.getCommentNodeContent(n) + "-->";
    else if (a.isDocumentTypeNode(n))
      out += "<!DOCTYPE " + a.getDocumentTypeNodeName(n) + ">";
  }
  return out;
}
module.exports = { HTML, SVG, MATH, words, empty, raw, adapter, serialize };
