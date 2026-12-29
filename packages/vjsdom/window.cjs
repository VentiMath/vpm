"use strict";
const { DOMSelector } = require("vasamuzakjp-dom-selector");
const { File, Blob } = require("node:buffer");
const vm = require("node:vm");
class DOMRect {
  constructor(x = 0, y = 0, width = 0, height = 0) {
    Object.assign(this, { x, y, width, height });
  }
  get top() {
    return Math.min(this.y, this.y + this.height);
  }
  get bottom() {
    return Math.max(this.y, this.y + this.height);
  }
  get left() {
    return Math.min(this.x, this.x + this.width);
  }
  get right() {
    return Math.max(this.x, this.x + this.width);
  }
  toJSON() {
    const { x, y, width, height, top, left, right, bottom } = this;
    return { x, y, width, height, top, left, right, bottom };
  }
  static fromRect(r = {}) {
    return new this(r.x, r.y, r.width, r.height);
  }
}
class Storage {
  #map = new Map();
  constructor() {
    const items = this.#map;
    return new Proxy(this, {
      get: (obj, k) => {
        if (typeof k === "string" && !(k in obj)) return items.get(k);
        const val = Reflect.get(obj, k, obj);
        return typeof val === "function" && k !== "constructor"
          ? val.bind(obj)
          : val;
      },
      set: (obj, k, v) => {
        items.set(String(k), String(v));
        return true;
      },
      has: (obj, k) => items.has(k) || k in obj,
      ownKeys: () => Array.from(items.keys()),
      getOwnPropertyDescriptor: (obj, k) =>
        items.has(k)
          ? {
              value: items.get(k),
              enumerable: true,
              writable: true,
              configurable: true,
            }
          : undefined,
      deleteProperty: (obj, k) => {
        items.delete(k);
        return true;
      },
    });
  }
  get length() {
    return this.#map.size;
  }
  getItem(k) {
    return this.#map.get(String(k)) ?? null;
  }
  setItem(k, v) {
    this.#map.set(String(k), String(v));
  }
  removeItem(k) {
    this.#map.delete(String(k));
  }
  key(i) {
    return [...this.#map.keys()][i] ?? null;
  }
  clear() {
    this.#map.clear();
  }
}
const NodeFilter = {
  SHOW_ALL: 4294967295,
  SHOW_ELEMENT: 1,
  SHOW_ATTRIBUTE: 2,
  SHOW_TEXT: 4,
  SHOW_COMMENT: 128,
  SHOW_DOCUMENT: 256,
  SHOW_DOCUMENT_FRAGMENT: 1024,
  FILTER_ACCEPT: 1,
  FILTER_REJECT: 2,
  FILTER_SKIP: 3,
};
module.exports = function createWindow(html, options, vc) {
  const report = (err) => vc.emit("jsdomError", err);
  const events = require("./events.cjs")(report);
  class Window extends events.EventTarget {}
  const w = new Window();
  const visual = !!options.pretendToBeVisual;
  const url = new URL(options.url ?? "about:blank");
  const navigator = {
    userAgent:
      "Mozilla/5.0 (" +
      process.platform +
      ") AppleWebKit/537.36 (KHTML, like Gecko) vjsdom/31.3.0",
    language: "en-US",
    languages: ["en-US", "en"],
    platform: "",
    onLine: true,
    cookieEnabled: true,
  };
  Object.assign(w, events, {
    window: w,
    self: w,
    parent: w,
    top: w,
    frames: w,
    Window,
    _report: report,
    navigator,
    DOMException,
    DOMRect,
    DOMRectReadOnly: DOMRect,
    NodeFilter,
    URL,
    URLSearchParams,
    location: url,
    Storage,
    localStorage: new Storage(),
    sessionStorage: new Storage(),
    Blob: globalThis.Blob ?? Blob,
    File: globalThis.File ?? File,
    FormData: globalThis.FormData,
    AbortController,
    AbortSignal,
    innerWidth: 1024,
    innerHeight: 768,
    outerWidth: 1024,
    outerHeight: 768,
    screen: { width: 0, height: 0, availWidth: 0, availHeight: 0 },
    devicePixelRatio: 1,
    scrollX: 0,
    scrollY: 0,
    pageXOffset: 0,
    pageYOffset: 0,
    performance,
    closed: false,
    queueMicrotask,
    atob,
    btoa,
    crypto: globalThis.crypto,
  });
  w.console = Object.create(console);
  for (const key of ["info", "debug", "log", "error", "warn", "trace", "dir"])
    w.console[key] = (...args) => vc.emit(key, ...args);
  Object.defineProperty(w, "origin", {
    get: () => url.origin,
    configurable: true,
  });
  if (!options.runScripts)
    for (const key of "Object Function Array String Error Symbol WeakMap Map Set WeakSet Number JSON Date Math Promise RegExp ArrayBuffer Uint8Array Uint8ClampedArray Int32Array Float32Array".split(
      " ",
    ))
      w[key] = globalThis[key];
  let context;
  w._context = () => {
    if (options.runScripts !== "outside-only")
      throw TypeError("Set runScripts to outside-only for explicit scripts");
    return (context ??= vm.createContext(w));
  };
  if (options.runScripts === "outside-only")
    w.eval = (code) => vm.runInContext(String(code), w._context());
  let timer = 0;
  const tasks = new Map();
  function schedule(fn, delay, repeat, args) {
    if (w.closed) return 0;
    if (typeof fn !== "function") throw TypeError("Expected timer callback");
    const id = ++timer;
    const handle = (repeat ? setInterval : setTimeout)(() => {
      if (!repeat) tasks.delete(id);
      try {
        fn.apply(w, args);
      } catch (e) {
        report(e);
      }
    }, delay);
    tasks.set(id, handle);
    return id;
  }
  w.setTimeout = (fn, ms, ...args) => schedule(fn, ms, false, args);
  w.setInterval = (fn, ms, ...args) => schedule(fn, ms, true, args);
  w.clearInterval = w.clearTimeout = (id) => {
    const task = tasks.get(id);
    if (task) {
      clearTimeout(task);
      tasks.delete(id);
    }
  };
  if (visual) {
    w.requestAnimationFrame = (fn) =>
      w.setTimeout(() => fn(performance.now()), 16);
    w.cancelAnimationFrame = w.clearTimeout;
  }
  w.close = () => {
    w.closed = true;
    w._discardObservers();
    for (const id of tasks.keys()) w.clearTimeout(id);
    w._listeners?.clear();
  };
  w.scroll = w.scrollTo = (x, y) => {
    w.pageXOffset = w.scrollX =
      x?.left ?? (typeof x === "number" ? x : w.scrollX);
    w.pageYOffset = w.scrollY = x?.top ?? y ?? w.scrollY;
  };
  w.focus = w.blur = w.print = () => {};
  w.open = () => undefined;
  const entries = [{ url: url.href, state: null }];
  let pos = 0;
  function history(state, href, add) {
    const next = href == null ? url : new URL(href, url);
    if (next.origin !== url.origin)
      throw new DOMException("Different origin", "SecurityError");
    if (add) entries.splice(++pos);
    entries[pos] = { url: next.href, state };
    url.href = next.href;
  }
  w.history = {
    get state() {
      return entries[pos].state;
    },
    get length() {
      return entries.length;
    },
    pushState: (s, t, h) => history(s, h, true),
    replaceState: (s, t, h) => history(s, h, false),
    go(n) {
      if (entries[pos + n]) {
        pos += n;
        url.href = entries[pos].url;
        w.dispatchEvent(new w.PopStateEvent("popstate", { state: this.state }));
      }
    },
    back() {
      this.go(-1);
    },
    forward() {
      this.go(1);
    },
  };
  const dom = require("./dom.cjs")(w);
  const { Parent, HTML, fill, serialize, adopt, fragment, exception } = dom;
  const makeElement = require("./elements.cjs")(w, dom);
  require("./styles.cjs")(w);
  let selectors;
  w._selectors = () => (selectors ??= new DOMSelector(w, w.document));
  function cursor(root, mask = NodeFilter.SHOW_ALL, filter, iterator) {
    const nodes = [];
    function scan(item) {
      const allowed = mask & (1 << (item.nodeType - 1)),
        verdict = !allowed
          ? 3
          : !filter
            ? 1
            : typeof filter === "function"
              ? filter(item)
              : filter.acceptNode(item);
      if (verdict === 1) nodes.push(item);
      if (iterator || verdict !== 2)
        for (const child of item._children) scan(child);
    }
    scan(root);
    let i = iterator ? -1 : nodes.indexOf(root);
    return {
      root,
      currentNode: root,
      nextNode() {
        if (i + 1 >= nodes.length) return null;
        return (this.currentNode = nodes[++i]);
      },
      previousNode() {
        if (i <= 0) return null;
        return (this.currentNode = nodes[--i]);
      },
      detach() {},
    };
  }
  class Range {
    constructor() {
      this.startContainer = this.endContainer = w.document;
      this.startOffset = this.endOffset = 0;
    }
    get collapsed() {
      return (
        this.startContainer === this.endContainer &&
        this.startOffset === this.endOffset
      );
    }
    get commonAncestorContainer() {
      let n = this.startContainer;
      while (n && !n.contains(this.endContainer)) n = n.parentNode;
      return n;
    }
    setStart(node, i) {
      this.startContainer = node;
      this.startOffset = i;
    }
    setEnd(node, i) {
      this.endContainer = node;
      this.endOffset = i;
    }
    selectNodeContents(el) {
      this.setStart(el, 0);
      this.setEnd(el, el.length ?? el.childNodes.length);
    }
    selectNode(el) {
      const p = el.parentNode,
        i = p._children.indexOf(el);
      this.setStart(p, i);
      this.setEnd(p, i + 1);
    }
    collapse(start = false) {
      if (start) this.setEnd(this.startContainer, this.startOffset);
      else this.setStart(this.endContainer, this.endOffset);
    }
    cloneRange() {
      return Object.assign(new Range(), this);
    }
    cloneContents() {
      const f = w.document.createDocumentFragment();
      if (this.startContainer.nodeType === 3) f.append(this.toString());
      else
        for (const child of this.startContainer._children.slice(
          this.startOffset,
          this.endOffset,
        ))
          f.append(child.cloneNode(true));
      return f;
    }
    createContextualFragment(source) {
      return fragment(
        w.document,
        source,
        this.startContainer.nodeType === 1 ? this.startContainer : null,
      );
    }
    getBoundingClientRect() {
      return new DOMRect();
    }
    getClientRects() {
      return [];
    }
    toString() {
      if (this.startContainer.nodeType === 3)
        return this.startContainer.data.slice(this.startOffset, this.endOffset);
      return this.cloneContents().textContent;
    }
  }
  let activeRange;
  const selection = {
    get rangeCount() {
      return +!!activeRange;
    },
    get anchorNode() {
      return activeRange?.startContainer ?? null;
    },
    get focusNode() {
      return activeRange?.endContainer ?? null;
    },
    get isCollapsed() {
      return activeRange?.collapsed ?? true;
    },
    getRangeAt(i) {
      if (!activeRange || i) throw exception("IndexSizeError");
      return activeRange;
    },
    addRange(r) {
      activeRange = r;
    },
    removeAllRanges() {
      activeRange = null;
    },
    toString() {
      return activeRange?.toString() ?? "";
    },
  };
  w.getSelection = () => selection;
  w.Range = Range;
  class Document extends Parent {
    constructor(view = null) {
      super(null, 9, "#document");
      this._version = 0;
      this.defaultView = view;
      this.contentType = "text/html";
      this.characterSet = "UTF-8";
      this.hidden = !visual;
      this.visibilityState = visual ? "visible" : "prerender";
      this.readyState = "loading";
      this._cookies = new Map();
      this.referrer = options.referrer ?? "";
      this.implementation = {
        createHTMLDocument: (title) => {
          const doc = new Document();
          fill(doc, "<!doctype html><html><head></head><body></body></html>");
          if (title != null) doc.title = title;
          return doc;
        },
        hasFeature: () => true,
      };
    }
    get documentElement() {
      return this.firstElementChild;
    }
    get doctype() {
      return this._children.find((x) => x.nodeType === 10) ?? null;
    }
    get body() {
      return (
        this.documentElement?._children.find(
          (n) => n.localName === "body" || n.localName === "frameset",
        ) ?? null
      );
    }
    get head() {
      return (
        this.documentElement?._children.find((n) => n.localName === "head") ??
        null
      );
    }
    get title() {
      return this.head?.querySelector("title")?.textContent ?? "";
    }
    set title(s) {
      if (!this.head) return;
      const el =
        this.head.querySelector("title") ??
        this.head.appendChild(this.createElement("title"));
      el.textContent = s;
    }
    get styleSheets() {
      return w._sheets(this);
    }
    get forms() {
      return this.getElementsByTagName("form");
    }
    get links() {
      return this.getElementsByTagName("a");
    }
    get images() {
      return this.getElementsByTagName("img");
    }
    get scripts() {
      return this.getElementsByTagName("script");
    }
    get location() {
      return this.defaultView?.location ?? null;
    }
    get URL() {
      return this.location?.href ?? "about:blank";
    }
    get documentURI() {
      return this.URL;
    }
    get compatMode() {
      return this.mode === "quirks" ? "BackCompat" : "CSS1Compat";
    }
    _base() {
      if (this._baseVersion !== this._version) {
        this._baseVersion = this._version;
        this._baseHref = this.head
          ?.querySelector("base[href]")
          ?.getAttribute("href");
      }
      try {
        return this._baseHref
          ? new URL(this._baseHref, this.URL).href
          : this.URL;
      } catch {
        return this.URL;
      }
    }
    get activeElement() {
      return this._focus ?? this.body ?? this.documentElement;
    }
    _setFocus(el) {
      const prev = this._focus ?? null;
      if (prev === el) return;
      this._focus = null;
      const emit = (item, t, other) =>
        item?.dispatchEvent(
          new w.FocusEvent(t, {
            relatedTarget: other,
            composed: true,
            bubbles: t.startsWith("focus"),
          }),
        );
      emit(prev, "blur", el);
      emit(prev, "focusout", el);
      if (this._focus) return;
      this._focus = el;
      emit(el, "focus", prev);
      if (this._focus === el) emit(el, "focusin", prev);
    }
    hasFocus() {
      return !!this._focus;
    }
    getSelection() {
      return selection;
    }
    get cookie() {
      return [...this._cookies].map(([k, v]) => k + "=" + v).join("; ");
    }
    set cookie(s) {
      const [pair, ...opts] = String(s).split(";"),
        i = pair.indexOf("=");
      if (i < 1) return;
      const k = pair.slice(0, i).trim();
      if (opts.some((x) => /^\s*max-age=0/i.test(x))) this._cookies.delete(k);
      else this._cookies.set(k, pair.slice(i + 1));
    }
    getElementById(id) {
      return super.getElementById(String(id));
    }
    getElementsByName(name) {
      return dom.live(
        this,
        () =>
          Array.from(this.getElementsByTagName("*")).filter(
            (n) => n.getAttribute("name") === name,
          ),
        w.NodeList,
      );
    }
    createElement(name) {
      return this.createElementNS(HTML, String(name).toLowerCase());
    }
    createElementNS(ns, name) {
      if (!name || /[\s<>/]/.test(name))
        throw exception("InvalidCharacterError");
      return makeElement(this, ns, name);
    }
    createTextNode(s) {
      return new w.Text(this, s);
    }
    createComment(s) {
      return new w.Comment(this, s);
    }
    createDocumentFragment() {
      return new w.DocumentFragment(this);
    }
    createRange() {
      return new Range();
    }
    createEvent(name) {
      const C =
        w[
          {
            Events: "Event",
            HTMLEvents: "Event",
            MouseEvents: "MouseEvent",
            UIEvents: "UIEvent",
          }[name] ?? name
        ];
      if (!C || (C !== w.Event && !(C.prototype instanceof w.Event)))
        throw exception("NotSupportedError");
      return new C("");
    }
    createNodeIterator(root, mask, filter) {
      return cursor(root, mask, filter, true);
    }
    createTreeWalker(root, mask, filter) {
      return cursor(root, mask, filter, false);
    }
    importNode(n, deep) {
      return this.adoptNode(n.cloneNode(deep));
    }
    adoptNode(n) {
      n.remove();
      adopt(n, this);
      return n;
    }
    open() {
      this.replaceChildren();
      this.readyState = "loading";
      return this;
    }
    write(...parts) {
      this.open();
      fill(this, parts.join(""));
    }
    writeln(...parts) {
      this.write(...parts, "\n");
    }
    close() {
      if (this.readyState === "complete") return;
      this.readyState = "interactive";
      this.dispatchEvent(new w.Event("DOMContentLoaded", { bubbles: true }));
      this.readyState = "complete";
      this.defaultView?.dispatchEvent(new w.Event("load"));
    }
    _serialize() {
      return serialize(this);
    }
  }
  w.Document = w.HTMLDocument = Document;
  w.DOMParser = class DOMParser {
    parseFromString(s, type) {
      if (type !== "text/html") throw exception("NotSupportedError");
      const d = new Document();
      fill(d, s);
      return d;
    }
  };
  w.XMLSerializer = class XMLSerializer {
    serializeToString(node) {
      return serialize(node, true);
    }
  };
  w.Image = function Image(width, height) {
    const img = w.document.createElement("img");
    if (width != null) img.width = width;
    if (height != null) img.height = height;
    return img;
  };
  w.FileReader = class FileReader extends w.EventTarget {
    constructor() {
      super();
      this.readyState = 0;
      this.result = this.error = null;
    }
    async _read(blob, mode) {
      if (this.readyState === 1) throw exception("InvalidStateError");
      this.readyState = 1;
      try {
        const value =
          mode === "text" ? await blob.text() : await blob.arrayBuffer();
        if (this.readyState !== 1) return;
        this.result =
          mode === "data"
            ? "data:" +
              (blob.type || "application/octet-stream") +
              ";base64," +
              Buffer.from(value).toString("base64")
            : value;
        this.readyState = 2;
        this.dispatchEvent(new w.ProgressEvent("load"));
      } catch (e) {
        this.error = e;
        this.readyState = 2;
        this.dispatchEvent(new w.ProgressEvent("error"));
      }
      this.dispatchEvent(new w.ProgressEvent("loadend"));
    }
    readAsDataURL(blob) {
      return this._read(blob, "data");
    }
    readAsText(blob) {
      return this._read(blob, "text");
    }
    readAsArrayBuffer(blob) {
      return this._read(blob, "array");
    }
    abort() {
      this.readyState = 2;
      this.dispatchEvent(new w.Event("abort"));
    }
  };
  w.document = new Document(w);
  options.beforeParse?.(w);
  fill(w.document, html);
  queueMicrotask(() => {
    if (!w.closed) w.document.close();
  });
  return w;
};
