"use strict";
const { parser } = require("vsax");

// native-run uses paths relative to the repository element. Keep all matching
// parents until the last segment so a missing field on one sibling cannot
// hide a match on another.
function select(root, path, first) {
  if (
    typeof path !== "string" ||
    !path ||
    path.startsWith("/") ||
    /[\[\]@]/.test(path)
  )
    throw new TypeError("Expected a relative element path");
  if (!root) return first ? null : [];
  let parents = [root];
  const names = path.split("/");
  let last = names.length - 1;
  if (names[last] === "") last--;
  for (let i = 0; i <= last; i++) {
    const tag = names[i];
    if (tag === ".") continue;
    if (!tag || tag === "..")
      throw new TypeError("Only relative child paths are supported");
    const matches = [];
    for (const parent of parents) {
      for (const item of parent.children) {
        if (tag !== "*" && item.tag !== tag) continue;
        if (first && i === last) return item;
        matches.push(item);
      }
    }
    parents = matches;
  }
  return first ? (parents[0] ?? null) : parents;
}

class Lookup {
  find(path) {
    return select(this.getroot(), path, true);
  }
  findall(path) {
    return select(this.getroot(), path, false);
  }
  findtext(path, fallback) {
    const match = this.find(path);
    return match ? match.text : fallback;
  }
}
class ElementNode extends Lookup {
  constructor(tag, attrs, root) {
    super();
    this.tag = tag;
    this.attrib = attrs;
    this.text = "";
    this.tail = root ? null : "";
    this.children = [];
  }
  getroot() {
    return this;
  }
  get(key, fallback) {
    return Object.hasOwn(this.attrib, key) ? this.attrib[key] : fallback;
  }
  keys() {
    return Object.keys(this.attrib);
  }
  items() {
    return Object.entries(this.attrib);
  }
  len() {
    return this.children.length;
  }
  getItem(index) {
    return this.children[index];
  }
  getchildren() {
    return this.children.slice();
  }
}

function XML(source) {
  const reader = parser(true),
    stack = [];
  let root;
  reader.onopentag = ({ name, attributes }) => {
    const node = new ElementNode(name, attributes, stack.length === 0);
    if (stack.length) stack[stack.length - 1].children.push(node);
    else root = node;
    stack.push(node);
  };
  reader.onclosetag = () => {
    stack.pop();
  };
  // Content after a closed child belongs to its tail, even when split
  // across a comment, character reference or CDATA section.
  reader.ontext = reader.oncdata = (value) => {
    const owner = stack[stack.length - 1];
    if (!owner) return;
    const children = owner.children;
    if (children.length) children[children.length - 1].tail += value;
    else owner.text += value;
  };
  reader.write(source).close();
  return root;
}
class ElementTree extends Lookup {
  constructor(root) {
    super();
    this.root = root;
  }
  getroot() {
    return this.root;
  }
  parse(source) {
    // A failed second parse leaves the previously accepted tree intact.
    this.root = XML(source);
    return this.root;
  }
}
function parse(source) {
  return new ElementTree(XML(source));
}
module.exports = { parse, XML, ElementTree };
