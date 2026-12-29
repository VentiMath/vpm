"use strict";
const parse = require("vparse5");
const HTML = "http://www.w3.org/1999/xhtml",
  SVG = "http://www.w3.org/2000/svg";
// A wide list should take one pass. Looking up nextSibling for every child
// would search the entire sibling list at each step.
function* walk(root) {
  const stack = [];
  let items = root._children,
    i = 0;
  while (i < items.length || stack.length) {
    if (i === items.length) {
      i = stack.pop();
      items = stack.pop();
      continue;
    }
    const n = items[i++];
    yield n;
    if (n._children.length) {
      stack.push(items, i);
      items = n._children;
      i = 0;
    }
  }
}
const exception = (name, message = name) => new DOMException(message, name);
module.exports = function dom(w) {
  const registrations = new Map();
  w._discardObservers = () => registrations.clear();
  class MutationRecord {}
  class MutationObserver {
    constructor(fn) {
      if (typeof fn !== "function") throw TypeError("Expected a callback");
      this._fn = fn;
      this._pending = [];
    }
    observe(node, opt) {
      if (!node || !Array.isArray(node._children))
        throw TypeError("Expected a Node");
      const o = { ...opt };
      o.attributes ??= !!(o.attributeOldValue || o.attributeFilter);
      o.characterData ??= !!o.characterDataOldValue;
      if (!(o.attributes || o.characterData || o.childList))
        throw TypeError("Specify a mutation type");
      if (!registrations.has(this)) registrations.set(this, new Map());
      registrations.get(this).set(node, o);
    }
    disconnect() {
      registrations.delete(this);
      this._pending = [];
    }
    takeRecords() {
      const records = this._pending;
      this._pending = [];
      return records;
    }
  }
  function mutation(
    target,
    type,
    name,
    old,
    added,
    removed,
    previousSibling = null,
    nextSibling = null,
  ) {
    const doc = target.ownerDocument || target;
    doc._version++;
    if (!registrations.size) return;
    for (const [watch, entries] of registrations) {
      let interested = false,
        include = false;
      for (let n = target; n; n = n.parentNode) {
        const o = entries.get(n);
        if (
          !o?.[type] ||
          (target !== n && !o.subtree) ||
          (name && o.attributeFilter && !o.attributeFilter.includes(name))
        )
          continue;
        interested = true;
        include ||=
          type === "attributes" ? o.attributeOldValue : o.characterDataOldValue;
      }
      if (!interested) continue;
      const record = Object.assign(new MutationRecord(), {
        target,
        type,
        attributeName: name ?? null,
        attributeNamespace: null,
        oldValue: include ? old : null,
        addedNodes: list(added || []),
        removedNodes: list(removed || []),
        previousSibling,
        nextSibling,
      });
      if (watch._pending.push(record) === 1)
        queueMicrotask(() => {
          const r = watch.takeRecords();
          if (r.length)
            try {
              watch._fn(r, watch);
            } catch (err) {
              w._report(err);
            }
        });
    }
  }
  const numeric = (k) => typeof k === "string" && /^(0|[1-9][0-9]*)$/.test(k);
  const collection = {
    get(obj, k, r) {
      if (numeric(k)) return obj._read()[k];
      if (typeof k === "string" && !(k in obj) && obj.namedItem)
        return obj.namedItem(k) ?? undefined;
      return Reflect.get(obj, k, r);
    },
    has(obj, k) {
      return numeric(k) ? Number(k) < obj.length : Reflect.has(obj, k);
    },
    ownKeys(obj) {
      return obj._read().map((_, i) => String(i));
    },
    getOwnPropertyDescriptor(obj, k) {
      if (numeric(k) && Number(k) < obj.length)
        return { configurable: true, enumerable: true, value: obj._read()[k] };
      return Reflect.getOwnPropertyDescriptor(obj, k);
    },
  };
  class NodeList {
    constructor(read) {
      this._read = read;
      return new Proxy(this, collection);
    }
    get length() {
      return this._read().length;
    }
    item(i) {
      return this._read()[i] ?? null;
    }
    [Symbol.iterator]() {
      return this.values();
    }
    forEach(cb, ctx) {
      this._read().forEach((n, i) => cb.call(ctx, n, i, this));
    }
    values() {
      return this._read().values();
    }
    keys() {
      return this._read().keys();
    }
    entries() {
      return this._read().entries();
    }
  }
  class HTMLCollection extends NodeList {
    namedItem(name) {
      if (!name) return null;
      return (
        this._read().find(
          (x) => x.id === name || x.getAttribute("name") === name,
        ) ?? null
      );
    }
  }
  function list(items) {
    return new NodeList(() => items);
  }
  function live(node, read, Type = HTMLCollection) {
    let version, items;
    return new Type(() => {
      const stamp = (node.ownerDocument || node)._version;
      if (!items || stamp !== version) {
        items = read();
        version = stamp;
      }
      return items;
    });
  }
  function elements(node, test) {
    const result = [];
    for (const n of walk(node)) if (n.nodeType === 1 && test(n)) result.push(n);
    return result;
  }
  function sibling(n, step, filter) {
    let p = n.parentNode;
    if (!p) return null;
    const a = p._children;
    for (let i = a.indexOf(n) + step; i >= 0 && i < a.length; i += step)
      if (!filter || a[i].nodeType === 1) return a[i];
    return null;
  }
  function adopt(n, d) {
    n.ownerDocument = d;
    for (const a of n._attrs || []) a.ownerDocument = d;
    for (const child of n._children) adopt(child, d);
    if (n.localName === "template") adopt(n.content, d);
  }
  function checkInsert(parent, node, ref) {
    if (!node?._children || typeof node.nodeType !== "number")
      throw TypeError("Expected a node");
    if (ref != null && ref.parentNode !== parent)
      throw exception("NotFoundError");
    if (
      ![1, 9, 11].includes(parent.nodeType) ||
      ![1, 3, 8, 10, 11].includes(node.nodeType) ||
      node.contains(parent)
    )
      throw exception("HierarchyRequestError");
  }
  function place(parent, node, ref, removed = []) {
    checkInsert(parent, node, ref);
    if (node === ref) return node;
    const doc = parent.ownerDocument || parent;
    const incoming = node.nodeType === 11 ? node._children : [node];
    if (node.nodeType === 11 && incoming.length) {
      node._children = [];
      for (const child of incoming) child.parentNode = null;
      mutation(node, "childList", null, null, [], incoming);
    }
    if (!incoming.length) {
      if (removed.length)
        mutation(parent, "childList", null, null, [], removed);
      return node;
    }
    for (const item of incoming) {
      if (item.parentNode) item.parentNode.removeChild(item);
      if (item.ownerDocument !== doc) adopt(item, doc);
      item.parentNode = parent;
    }
    const a = parent._children,
      i = ref ? a.indexOf(ref) : a.length;
    if (incoming.length < 4096) a.splice(i, 0, ...incoming);
    else
      for (let j = 0; j < incoming.length; j += 4096)
        a.splice(i + j, 0, ...incoming.slice(j, j + 4096));
    mutation(
      parent,
      "childList",
      null,
      null,
      incoming,
      removed,
      a[i - 1] ?? null,
      ref ?? null,
    );
    return node;
  }
  function insertMany(p, ref, nodes) {
    for (const n of nodes)
      place(
        p,
        n?.nodeType ? n : (p.ownerDocument || p).createTextNode(String(n)),
        ref,
      );
  }
  class Node extends w.EventTarget {
    constructor(ownerDocument, nodeType, nodeName) {
      super();
      this.nodeType = nodeType;
      this.nodeName = nodeName;
      this.ownerDocument = ownerDocument;
      this.parentNode = null;
      this._children = [];
    }
    get parentElement() {
      return this.parentNode?.nodeType === 1 ? this.parentNode : null;
    }
    get childNodes() {
      return (this._list ??= new NodeList(() => this._children));
    }
    get firstChild() {
      return this._children[0] ?? null;
    }
    get lastChild() {
      return this._children.at(-1) ?? null;
    }
    get previousSibling() {
      return sibling(this, -1);
    }
    get nextSibling() {
      return sibling(this, 1);
    }
    get previousElementSibling() {
      return sibling(this, -1, true);
    }
    get nextElementSibling() {
      return sibling(this, 1, true);
    }
    get isConnected() {
      return this.getRootNode({ composed: true }).nodeType === 9;
    }
    get baseURI() {
      return (this.ownerDocument || this)._base();
    }
    getRootNode(opts) {
      let root = this;
      while (root.parentNode) root = root.parentNode;
      return opts?.composed && root.host ? root.host.getRootNode(opts) : root;
    }
    hasChildNodes() {
      return !!this._children.length;
    }
    contains(n) {
      for (; n; n = n.parentNode) if (n === this) return true;
      return false;
    }
    isSameNode(n) {
      return n === this;
    }
    compareDocumentPosition(n) {
      if (this === n) return 0;
      const a = this.getRootNode();
      if (a !== n.getRootNode()) return 37;
      if (this.contains(n)) return 20;
      if (n.contains(this)) return 10;
      for (const item of walk(a)) {
        if (item === n) return 2;
        if (item === this) return 4;
      }
    }
    get nodeValue() {
      return null;
    }
    set nodeValue(v) {}
    get textContent() {
      if (this.nodeType === 9 || this.nodeType === 10) return null;
      let out = "";
      for (const child of this._children)
        if (child.nodeType === 3 || child.nodeType === 1)
          out += child.textContent;
      return out;
    }
    set textContent(v) {
      if (this.nodeType !== 9 && this.nodeType !== 10)
        this.replaceChildren(...(v == null || v === "" ? [] : [String(v)]));
    }
    appendChild(node) {
      return place(this, node, null);
    }
    insertBefore(node, ref) {
      return place(this, node, ref ?? null);
    }
    removeChild(node) {
      if (!node || node.parentNode !== this) throw exception("NotFoundError");
      const doc = this.ownerDocument || this;
      if (node.contains(doc._focus)) doc._focus = null;
      const a = this._children,
        i = a.indexOf(node);
      a.splice(i, 1);
      node.parentNode = null;
      mutation(
        this,
        "childList",
        null,
        null,
        [],
        [node],
        a[i - 1] ?? null,
        a[i] ?? null,
      );
      return node;
    }
    replaceChild(node, old) {
      checkInsert(this, node, old);
      if (node !== old) {
        this.insertBefore(node, old);
        this.removeChild(old);
      }
      return old;
    }
    remove() {
      this.parentNode?.removeChild(this);
    }
    before(...nodes) {
      if (this.parentNode) insertMany(this.parentNode, this, nodes);
    }
    after(...nodes) {
      if (this.parentNode) insertMany(this.parentNode, this.nextSibling, nodes);
    }
    replaceWith(...nodes) {
      this.before(...nodes);
      if (!nodes.includes(this)) this.remove();
    }
    cloneNode(deep = false) {
      const d = this.ownerDocument || this;
      let n;
      switch (this.nodeType) {
        case 1:
          n = d.createElementNS(this.namespaceURI, this.localName);
          for (const a of this._attrs)
            n.setAttributeNS(a.namespaceURI, a.name, a.value);
          if (this._value !== undefined) n._value = this._value;
          if (this._checked !== undefined) n._checked = this._checked;
          break;
        case 3:
          return d.createTextNode(this.data);
        case 8:
          return d.createComment(this.data);
        case 10:
          return new DocumentType(d, this.name, this.publicId, this.systemId);
        case 11:
          n = d.createDocumentFragment();
          break;
        default:
          throw exception("NotSupportedError");
      }
      if (deep) {
        const template = this.localName === "template";
        for (const child of (template ? this.content : this)._children)
          (template ? n.content : n).appendChild(child.cloneNode(true));
      }
      return n;
    }
    normalize() {
      for (const n of this._children.slice()) {
        if (n.nodeType === 3) {
          if (!n.data) n.remove();
          else if (n.previousSibling?.nodeType === 3) {
            n.previousSibling.data += n.data;
            n.remove();
          }
        } else n.normalize();
      }
    }
  }
  for (const target of [Node, Node.prototype])
    Object.assign(target, {
      ELEMENT_NODE: 1,
      ATTRIBUTE_NODE: 2,
      TEXT_NODE: 3,
      COMMENT_NODE: 8,
      DOCUMENT_NODE: 9,
      DOCUMENT_TYPE_NODE: 10,
      DOCUMENT_FRAGMENT_NODE: 11,
      DOCUMENT_POSITION_DISCONNECTED: 1,
      DOCUMENT_POSITION_PRECEDING: 2,
      DOCUMENT_POSITION_FOLLOWING: 4,
      DOCUMENT_POSITION_CONTAINS: 8,
      DOCUMENT_POSITION_CONTAINED_BY: 16,
      DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC: 32,
    });
  class Parent extends Node {
    get children() {
      return (this._elements ??= live(this, () =>
        this._children.filter((n) => n.nodeType === 1),
      ));
    }
    get childElementCount() {
      return this.children.length;
    }
    get firstElementChild() {
      return this._children.find((n) => n.nodeType === 1) ?? null;
    }
    get lastElementChild() {
      return this._children.findLast((n) => n.nodeType === 1) ?? null;
    }
    append(...nodes) {
      insertMany(this, null, nodes);
    }
    prepend(...nodes) {
      insertMany(this, this.firstChild, nodes);
    }
    replaceChildren(...nodes) {
      for (const n of nodes) if (n?.nodeType) checkInsert(this, n, null);
      const d = this.ownerDocument || this;
      let replacement;
      if (nodes.length === 1)
        replacement = nodes[0]?.nodeType
          ? nodes[0]
          : d.createTextNode(String(nodes[0]));
      else if (nodes.length) {
        replacement = d.createDocumentFragment();
        insertMany(replacement, null, nodes);
      }
      const removed = this._children;
      this._children = [];
      for (const n of removed) n.parentNode = null;
      if (d._focus && !d._focus.isConnected) d._focus = null;
      if (replacement) place(this, replacement, null, removed);
      else if (removed.length)
        mutation(this, "childList", null, null, [], removed);
    }
    querySelector(s) {
      return w._selectors().querySelector(s, this);
    }
    querySelectorAll(s) {
      return list(w._selectors().querySelectorAll(s, this));
    }
    getElementsByTagName(tag) {
      const lower = tag.toLowerCase();
      return live(this, () =>
        elements(
          this,
          (n) =>
            tag === "*" ||
            n.localName === (n.namespaceURI === HTML ? lower : tag),
        ),
      );
    }
    getElementsByTagNameNS(ns, tag) {
      return live(this, () =>
        elements(
          this,
          (n) =>
            (ns === "*" || n.namespaceURI === ns) &&
            (tag === "*" || n.localName === tag),
        ),
      );
    }
    getElementsByClassName(names) {
      const parts = names.trim().split(/\s+/);
      return live(this, () =>
        elements(
          this,
          (n) => !!names && parts.every((x) => n.classList.contains(x)),
        ),
      );
    }
    getElementById(id) {
      if (id)
        for (const child of walk(this))
          if (child.nodeType === 1 && child.id === id) return child;
      return null;
    }
  }
  class CharacterData extends Node {
    constructor(doc, type, name, data) {
      super(doc, type, name);
      this._text = String(data);
    }
    get data() {
      return this._text;
    }
    set data(v) {
      const old = this._text;
      this._text = String(v);
      mutation(this, "characterData", null, old);
    }
    get nodeValue() {
      return this.data;
    }
    set nodeValue(v) {
      this.data = v ?? "";
    }
    get textContent() {
      return this.data;
    }
    set textContent(v) {
      this.nodeValue = v;
    }
    get length() {
      return this._text.length;
    }
    appendData(v) {
      this.data += v;
    }
    substringData(i, n) {
      return this.data.slice(i, i + n);
    }
    replaceData(i, n, v) {
      this.data = this.data.slice(0, i) + v + this.data.slice(i + n);
    }
    deleteData(i, n) {
      this.replaceData(i, n, "");
    }
    insertData(i, v) {
      this.replaceData(i, 0, v);
    }
  }
  class Text extends CharacterData {
    constructor(doc, s) {
      super(doc, 3, "#text", s);
    }
    splitText(i) {
      if (i > this.length || i < 0) throw exception("IndexSizeError");
      const other = this.ownerDocument.createTextNode(this.data.slice(i));
      this.data = this.data.slice(0, i);
      this.after(other);
      return other;
    }
  }
  class Comment extends CharacterData {
    constructor(doc, s) {
      super(doc, 8, "#comment", s);
    }
  }
  class DocumentType extends Node {
    constructor(doc, name, publicId, systemId) {
      super(doc, 10, name);
      Object.assign(this, { name, publicId, systemId });
    }
  }
  class DocumentFragment extends Parent {
    constructor(doc = w.document) {
      super(doc, 11, "#document-fragment");
    }
  }
  class ShadowRoot extends DocumentFragment {
    constructor(host, mode) {
      super(host.ownerDocument);
      this.host = host;
      this.mode = mode;
    }
    get innerHTML() {
      return serialize(this);
    }
    set innerHTML(v) {
      this.replaceChildren(fragment(this.ownerDocument, v));
    }
  }
  function applyAttrs(n, attrs) {
    for (const a of attrs) {
      const key = a.prefix ? a.prefix + ":" + a.name : a.name;
      if (!n.hasAttribute(key))
        n.setAttributeNS(a.namespace ?? null, key, a.value);
    }
  }
  function adapter(doc) {
    function insertText(p, s, ref = null) {
      const prev = ref ? ref.previousSibling : p.lastChild;
      if (prev?.nodeType === 3) prev.appendData(s);
      else p.insertBefore(doc.createTextNode(s), ref);
    }
    return {
      ...parse.defaultTreeAdapter,
      createDocument: () => doc,
      createDocumentFragment: () => doc.createDocumentFragment(),
      createElement: (tag, ns, attrs) => {
        const el = doc.createElementNS(ns, tag);
        applyAttrs(el, attrs);
        return el;
      },
      createCommentNode: (s) => doc.createComment(s),
      appendChild: (p, n) => p.appendChild(n),
      insertBefore: (p, n, r) => p.insertBefore(n, r),
      detachNode: (n) => n.remove(),
      insertText,
      insertTextBefore: insertText,
      adoptAttributes: applyAttrs,
      setDocumentType: (d, ...args) =>
        d.appendChild(new DocumentType(d, ...args)),
      getTagName: (n) => n.localName,
      getChildNodes: (n) => n._children,
      getAttrList: (n) =>
        n._attrs.map((a) => ({
          name: a.localName,
          prefix: a.prefix,
          namespace: a.namespaceURI,
          value: a.value,
        })),
      getTextNodeContent: (n) => n.data,
      isTextNode: (n) => n.nodeType === 3,
      isElementNode: (n) => n.nodeType === 1,
      isCommentNode: (n) => n.nodeType === 8,
      isDocumentTypeNode: (n) => n.nodeType === 10,
    };
  }
  function serialize(node, outer = false) {
    return parse[outer ? "serializeOuter" : "serialize"](node, {
      treeAdapter: adapter(node.ownerDocument || node),
      scriptingEnabled: false,
    });
  }
  function fragment(doc, source, el = null) {
    return parse.parseFragment(el, String(source ?? ""), {
      treeAdapter: adapter(doc),
      scriptingEnabled: false,
    });
  }
  function fill(doc, source) {
    parse.parse(String(source), {
      treeAdapter: adapter(doc),
      scriptingEnabled: false,
    });
  }
  Object.assign(w, {
    Node,
    NodeList,
    HTMLCollection,
    DocumentType,
    CharacterData,
    Text,
    Comment,
    DocumentFragment,
    ShadowRoot,
    MutationObserver,
    MutationRecord,
  });
  return {
    Parent,
    HTML,
    SVG,
    walk,
    mutation,
    list,
    live,
    fill,
    fragment,
    serialize,
    adopt,
    exception,
  };
};
