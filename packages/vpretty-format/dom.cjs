"use strict";
const { block } = require("./values.cjs");
const paint = (pair, text) => pair.open + text + pair.close;
const markupText = (text) =>
  text.replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// Dispatch by DOM interfaces rather than the renderer window's constructors.
// That includes test documents created in jsdom and elements inside iframes.
const DOMElement = {
  test(value) {
    if (!value || typeof value !== "object") return false;
    const name = value.constructor?.name;
    switch (value.nodeType) {
      case 1:
        return (
          typeof value.tagName === "string" &&
          !!value.attributes &&
          !!value.childNodes
        );
      case 3:
        return name === "Text";
      case 8:
        return name === "Comment";
      case 11:
        return name === "DocumentFragment";
      default:
        return false;
    }
  },
  serialize(node, c, pad, depth, refs, print) {
    const colors = c.colors;
    if (node.nodeType === 3)
      return paint(colors.content, markupText(node.data));
    if (node.nodeType === 8)
      return paint(colors.comment, "<!--" + markupText(node.data) + "-->");
    const tag =
      node.nodeType === 11 ? "DocumentFragment" : node.tagName.toLowerCase();
    const head = "<" + tag;
    if (depth >= c.maxDepth)
      return paint(colors.tag, head) + " …" + paint(colors.tag, " />");
    const attrs = Array.from(node.attributes ?? [], (attr) => attr.name).sort();
    const next = pad + c.indent;
    const children = node.childNodes;
    const line = c.spacingOuter + pad;
    const inside = c.spacingOuter + next;
    let text = colors.tag.open + head;
    if (attrs.length) text += colors.tag.close;
    for (const name of attrs) {
      const value = print(node.getAttribute(name), c, next, depth + 1, refs);
      text +=
        c.spacingInner +
        next +
        paint(colors.prop, name) +
        "=" +
        paint(colors.value, value);
    }
    if (attrs.length) text += line + colors.tag.open;
    if (!children.length)
      return text + (!attrs.length || c.min ? " />" : "/>") + colors.tag.close;
    text += ">" + colors.tag.close;
    for (let i = 0; i < children.length; i++)
      text += inside + print(children[i], c, next, depth + 1, refs);
    return text + line + paint(colors.tag, "</" + tag + ">");
  },
};

const DOMCollection = {
  test(value) {
    const type = value?.constructor?.name;
    return (
      type === "NodeList" ||
      type === "DOMStringMap" ||
      type === "NamedNodeMap" ||
      /^HTML\w*Collection$/.test(type)
    );
  },
  serialize(value, c, pad, depth, refs, print) {
    const type = value.constructor.name;
    if (depth >= c.maxDepth) return "[" + type + "]";
    const next = pad + c.indent;
    const child = (x) => print(x, c, next, depth + 1, refs);
    const rows = [];
    let truncated = false;
    const list = type !== "NamedNodeMap" && type !== "DOMStringMap";
    if (list) {
      for (let i = 0; i < value.length; i++) {
        if (i >= c.maxWidth) {
          truncated = true;
          rows.push("…");
          break;
        }
        rows.push(child(value[i]));
      }
    } else {
      const entries =
        type === "NamedNodeMap"
          ? Object.fromEntries(Array.from(value, (a) => [a.name, a.value]))
          : value;
      const keys = Object.keys(entries);
      if (c.compareKeys !== null) keys.sort(c.compareKeys);
      for (const key of keys)
        rows.push(child(key) + ": " + child(entries[key]));
    }
    return block(c.min ? "" : type, list, rows, c, pad, truncated);
  },
};
module.exports = { DOMCollection, DOMElement };
