"use strict";
module.exports = function elements(w, dom) {
  const {
    Parent,
    HTML,
    SVG,
    mutation,
    list,
    live,
    fragment,
    serialize,
    exception,
  } = dom;
  const { CSSStyleDeclaration } = require("vcssstyle");
  const nullRect = () => new w.DOMRect();
  class DOMTokenList {
    constructor(el, key) {
      this._el = el;
      this._key = key;
      return new Proxy(this, {
        get: (self, k, r) =>
          typeof k === "string" && /^\d+$/.test(k)
            ? self._tokens()[+k]
            : Reflect.get(self, k, r),
      });
    }
    get value() {
      return this._el.getAttribute(this._key) || "";
    }
    set value(s) {
      this._el.setAttribute(this._key, s);
    }
    _tokens() {
      const s = this.value;
      if (this._last !== s) {
        this._last = s;
        this._items = s.trim() ? [...new Set(s.trim().split(/\s+/))] : [];
      }
      return this._items;
    }
    get length() {
      return this._tokens().length;
    }
    item(n) {
      return this._tokens()[n] ?? null;
    }
    contains(token) {
      return this._tokens().includes(token);
    }
    _validate(args) {
      for (const t of args)
        if (!t || /\s/.test(t))
          throw exception(t ? "InvalidCharacterError" : "SyntaxError");
    }
    add(...args) {
      this._validate(args);
      this.value = [...new Set([...this._tokens(), ...args])].join(" ");
    }
    remove(...args) {
      this._validate(args);
      this.value = this._tokens()
        .filter((t) => !args.includes(t))
        .join(" ");
    }
    toggle(t, force) {
      const has = this.contains(t),
        want = force === undefined ? !has : !!force;
      if (has !== want) this[want ? "add" : "remove"](t);
      return want;
    }
    replace(a, b) {
      this._validate([a, b]);
      if (!this.contains(a)) return false;
      this.value = [
        ...new Set(this._tokens().map((x) => (x === a ? b : x))),
      ].join(" ");
      return true;
    }
    toString() {
      return this.value;
    }
    forEach(fn, ctx) {
      this._tokens().forEach((x, i) => fn.call(ctx, x, i, this));
    }
    [Symbol.iterator]() {
      return this._tokens()[Symbol.iterator]();
    }
  }
  function dataset(el) {
    const name = (k) =>
      "data-" + k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
    return new Proxy(
      {},
      {
        get: (o, k) =>
          typeof k !== "string" ? o[k] : (el.getAttribute(name(k)) ?? o[k]),
        set(o, k, v) {
          if (/-[a-z]/.test(k)) throw exception("SyntaxError");
          el.setAttribute(name(k), v);
          return true;
        },
        deleteProperty(o, k) {
          el.removeAttribute(name(k));
          return true;
        },
        has: (o, k) => typeof k === "string" && el.hasAttribute(name(k)),
        ownKeys: () =>
          el
            .getAttributeNames()
            .filter((k) => k.startsWith("data-"))
            .map((k) =>
              k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase()),
            ),
        getOwnPropertyDescriptor(o, k) {
          if (typeof k === "string" && el.hasAttribute(name(k)))
            return {
              enumerable: true,
              configurable: true,
              writable: true,
              value: el.getAttribute(name(k)),
            };
        },
      },
    );
  }
  class Attr extends w.Node {
    constructor(el, name, ns, value) {
      super(el.ownerDocument, 2, name);
      this.ownerElement = el;
      this.name = name;
      this.namespaceURI = ns;
      const sep = ns ? name.indexOf(":") : -1;
      this.prefix = sep < 0 ? null : name.slice(0, sep);
      this.localName = name.slice(sep + 1);
      this._v = value;
    }
    get value() {
      return this._v;
    }
    set value(v) {
      if (this.ownerElement)
        this.ownerElement.setAttributeNS(this.namespaceURI, this.name, v);
      else this._v = String(v);
    }
    get nodeValue() {
      return this.value;
    }
    set nodeValue(v) {
      this.value = v;
    }
    get textContent() {
      return this.value;
    }
    set textContent(v) {
      this.value = v;
    }
  }
  class NamedNodeMap extends w.NodeList {
    namedItem(k) {
      return this.getNamedItem(k);
    }
    getNamedItem(k) {
      return this._read().find((a) => a.name === k) ?? null;
    }
    getNamedItemNS(ns, k) {
      return (
        this._read().find((a) => a.namespaceURI === ns && a.localName === k) ??
        null
      );
    }
  }
  class Element extends Parent {
    constructor(doc, localName, ns = HTML) {
      super(doc, 1, ns === HTML ? localName.toUpperCase() : localName);
      this.tagName = this.nodeName;
      this.localName = localName;
      this.namespaceURI = ns;
      this.prefix = null;
      this._attrs = [];
      this.scrollTop = this.scrollLeft = 0;
      if (localName === "template") this.content = doc.createDocumentFragment();
    }
    get attributes() {
      return (this._attributes ??= new NamedNodeMap(() => this._attrs));
    }
    getAttributeNames() {
      return this._attrs.map((a) => a.name);
    }
    hasAttributes() {
      return this._attrs.length > 0;
    }
    _key(name) {
      return this.namespaceURI === HTML
        ? String(name).toLowerCase()
        : String(name);
    }
    getAttributeNode(key) {
      const name = this._key(key);
      return this._attrs.find((a) => a.name === name) ?? null;
    }
    getAttributeNodeNS(ns, name) {
      return (
        this._attrs.find(
          (a) => a.localName === name && a.namespaceURI === ns,
        ) ?? null
      );
    }
    getAttribute(k) {
      return this.getAttributeNode(k)?.value ?? null;
    }
    getAttributeNS(ns, k) {
      return this.getAttributeNodeNS(ns, k)?.value ?? null;
    }
    hasAttribute(k) {
      return this.getAttributeNode(k) !== null;
    }
    hasAttributeNS(ns, k) {
      return this.getAttributeNodeNS(ns, k) !== null;
    }
    setAttribute(k, v) {
      this.setAttributeNS(null, this._key(k), v);
    }
    setAttributeNS(ns, name, v) {
      if (!name || /[\0\s"'>/=]/.test(name))
        throw exception("InvalidCharacterError");
      const value = String(v),
        attr = this._attrs.find(
          (a) => a.name === name && a.namespaceURI === ns,
        );
      const old = attr?.value ?? null;
      if (attr) attr._v = value;
      else this._attrs.push(new Attr(this, name, ns, value));
      this._changed(name, old, value);
    }
    _changed(name, old, value) {
      if (name === "style" && this._style && !this._syncing) {
        this._syncing = true;
        try {
          this._style.cssText = value ?? "";
        } finally {
          this._syncing = false;
        }
      }
      mutation(this, "attributes", name, old);
      if (
        this.localName === "details" &&
        name === "open" &&
        (old === null) !== (value === null)
      ) {
        w.clearTimeout(this._toggleTask);
        this._toggleTask = w.setTimeout(
          () => this.dispatchEvent(new w.Event("toggle")),
          0,
        );
      }
    }
    removeAttribute(k) {
      this._remove(this.getAttributeNode(k));
    }
    removeAttributeNS(ns, k) {
      this._remove(this.getAttributeNodeNS(ns, k));
    }
    _remove(a) {
      if (!a) return;
      this._attrs.splice(this._attrs.indexOf(a), 1);
      a.ownerElement = null;
      this._changed(a.name, a.value, null);
    }
    toggleAttribute(k, force) {
      const old = this.hasAttribute(k),
        on = force === undefined ? !old : !!force;
      if (on !== old) {
        if (on) this.setAttribute(k, "");
        else this.removeAttribute(k);
      }
      return on;
    }
    get classList() {
      return (this._classes ??= new DOMTokenList(this, "class"));
    }
    get dataset() {
      return (this._data ??= dataset(this));
    }
    get style() {
      if (!this._style) {
        this._style = new CSSStyleDeclaration((text) => {
          if (this._syncing) return;
          this._syncing = true;
          try {
            this.setAttribute("style", text);
          } finally {
            this._syncing = false;
          }
        });
        const s = this.getAttribute("style");
        if (s) {
          this._syncing = true;
          try {
            this._style.cssText = s;
          } finally {
            this._syncing = false;
          }
        }
      }
      return this._style;
    }
    set style(s) {
      this.style.cssText = s;
    }
    get innerHTML() {
      return serialize(this);
    }
    set innerHTML(html) {
      const root = this.localName === "template" ? this.content : this;
      root.replaceChildren(fragment(this.ownerDocument, html, this));
    }
    get outerHTML() {
      return serialize(this, true);
    }
    set outerHTML(html) {
      if (this.parentNode)
        this.replaceWith(
          fragment(this.ownerDocument, html, this.parentElement),
        );
    }
    insertAdjacentHTML(where, s) {
      this._adjacent(
        where,
        fragment(
          this.ownerDocument,
          s,
          /^(beforebegin|afterend)$/i.test(where) ? this.parentElement : this,
        ),
      );
    }
    insertAdjacentText(where, s) {
      this._adjacent(where, this.ownerDocument.createTextNode(s));
    }
    insertAdjacentElement(where, node) {
      return this._adjacent(where, node);
    }
    _adjacent(where, node) {
      switch (where.toLowerCase()) {
        case "beforebegin":
          return this.parentNode?.insertBefore(node, this) ?? null;
        case "afterbegin":
          return this.insertBefore(node, this.firstChild);
        case "beforeend":
          return this.appendChild(node);
        case "afterend":
          return this.parentNode?.insertBefore(node, this.nextSibling) ?? null;
        default:
          throw exception("SyntaxError");
      }
    }
    matches(s) {
      return w._selectors().matches(s, this);
    }
    closest(s) {
      return w._selectors().closest(s, this);
    }
    attachShadow(opts) {
      if (this._shadow) throw exception("NotSupportedError");
      return (this._shadow = new w.ShadowRoot(this, opts.mode));
    }
    get shadowRoot() {
      return this._shadow?.mode === "open" ? this._shadow : null;
    }
    getBoundingClientRect() {
      return nullRect();
    }
    getClientRects() {
      return [];
    }
    scrollIntoView() {}
    scrollTo(x, y) {
      this.scrollTop = x?.top ?? y ?? this.scrollTop;
      this.scrollLeft =
        x?.left ?? (typeof x === "number" ? x : this.scrollLeft);
    }
    focus() {
      if (
        this.isConnected &&
        !this.disabled &&
        (this.hasAttribute("tabindex") || canFocus(this))
      )
        this.ownerDocument._setFocus(this);
    }
    blur() {
      if (this.ownerDocument._focus === this)
        this.ownerDocument._setFocus(null);
    }
    get tabIndex() {
      return this.hasAttribute("tabindex")
        ? Number(this.getAttribute("tabindex")) || 0
        : canFocus(this)
          ? 0
          : -1;
    }
    set tabIndex(v) {
      this.setAttribute("tabindex", v);
    }
  }
  for (const key of [
    "clientWidth",
    "clientHeight",
    "clientLeft",
    "clientTop",
    "scrollHeight",
    "scrollWidth",
    "offsetTop",
    "offsetLeft",
    "offsetWidth",
    "offsetHeight",
  ])
    Object.defineProperty(Element.prototype, key, {
      configurable: true,
      get() {
        return 0;
      },
    });
  const canFocus = (el) =>
    /^(button|textarea|select|iframe|summary)$/.test(el.localName) ||
    (el.localName === "input" && el.type !== "hidden") ||
    (el.localName === "a" && el.hasAttribute("href")) ||
    el.isContentEditable;
  const reflect = (ctor, keys, bool = false) => {
    for (const name of keys.split(" ")) {
      const [key, attr = key.toLowerCase()] = name.split(":");
      Object.defineProperty(ctor.prototype, key, {
        configurable: true,
        enumerable: true,
        get() {
          return bool
            ? this.hasAttribute(attr)
            : (this.getAttribute(attr) ?? "");
        },
        set(v) {
          if (bool) this.toggleAttribute(attr, !!v);
          else this.setAttribute(attr, v);
        },
      });
    }
  };
  reflect(Element, "id className:class slot role");
  class HTMLElement extends Element {
    get isContentEditable() {
      return (
        this.contentEditable === "true" ||
        this.getAttribute("contenteditable") === ""
      );
    }
    get innerText() {
      return this.textContent;
    }
    set innerText(v) {
      this.textContent = v;
    }
    click() {
      if (this.disabled || this._clicking) return;
      this._clicking = true;
      try {
        this.dispatchEvent(
          new w.PointerEvent("click", {
            bubbles: true,
            cancelable: true,
            composed: true,
            view: w,
          }),
        );
      } finally {
        this._clicking = false;
      }
    }
  }
  reflect(HTMLElement, "title lang dir accessKey contentEditable");

  for (const key of ["hidden", "inert"]) reflect(HTMLElement, key, true);
  class SVGElement extends Element {
    get ownerSVGElement() {
      return this.parentElement?.closest("svg") ?? null;
    }
    get className() {
      const el = this;
      return {
        get baseVal() {
          return el.getAttribute("class") || "";
        },
        set baseVal(v) {
          el.setAttribute("class", v);
        },
        get animVal() {
          return this.baseVal;
        },
      };
    }
  }
  class SVGSVGElement extends SVGElement {}
  class MathMLElement extends Element {}
  class FormField extends HTMLElement {
    get form() {
      return this.hasAttribute("form")
        ? this.ownerDocument.getElementById(this.getAttribute("form"))
        : this.closest("form");
    }
    get labels() {
      return list(
        [...this.ownerDocument.getElementsByTagName("label")].filter(
          (x) => x.control === this,
        ),
      );
    }
    get validity() {
      const valueMissing =
        this.required &&
        (!this.value || (this.type === "checkbox" && !this.checked));
      return {
        valid: !valueMissing && !this._message,
        valueMissing,
        customError: !!this._message,
      };
    }
    get willValidate() {
      return !this.disabled && !this.readOnly && this.type !== "hidden";
    }
    setCustomValidity(v) {
      this._message = String(v);
    }
    checkValidity() {
      return !this.willValidate || this.validity.valid;
    }
    reportValidity() {
      return this.checkValidity();
    }
  }
  reflect(FormField, "name placeholder autocomplete");
  reflect(FormField, "disabled required readOnly autofocus multiple", true);
  function notify(el) {
    for (const type of ["input", "change"])
      el.dispatchEvent(
        new w.Event(type, { bubbles: true, composed: type === "input" }),
      );
  }
  class HTMLInputElement extends FormField {
    get type() {
      return this.getAttribute("type")?.toLowerCase() || "text";
    }
    set type(v) {
      this.setAttribute("type", v);
    }
    get value() {
      return (
        this._value ??
        this.getAttribute("value") ??
        (/^(checkbox|radio)$/.test(this.type) ? "on" : "")
      );
    }
    set value(v) {
      if (this.type === "file" && v) throw exception("InvalidStateError");
      this._value = String(v ?? "");
      this._start = this._end = this._value.length;
    }
    get valueAsNumber() {
      return this.value === "" ? NaN : Number(this.value);
    }
    set valueAsNumber(n) {
      this.value = Number.isNaN(n) ? "" : String(n);
    }
    get checked() {
      return this._checked ?? this.defaultChecked;
    }
    set checked(v) {
      this._setChecked(v);
    }
    _setChecked(v) {
      this._checked = !!v;
      if (v && this.type === "radio" && this.name)
        for (const el of this.getRootNode().querySelectorAll(
          'input[type="radio"]',
        ))
          if (el !== this && el.name === this.name && el.form === this.form)
            el._checked = false;
    }
    get files() {
      return this.type === "file" ? (this._files ??= []) : null;
    }
    set files(v) {
      this._files = v;
    }
    _toggle() {
      if (
        !/^(radio|checkbox)$/.test(this.type) ||
        (this.type === "radio" && this.checked)
      )
        return;
      const before = this.checked,
        was = this.indeterminate;
      const other =
        this.type === "radio" && this.name
          ? [...this.getRootNode().querySelectorAll("input:checked")].find(
              (n) =>
                n.type === "radio" &&
                n.name === this.name &&
                n.form === this.form,
            )
          : null;
      // Native activation must bypass any value tracker installed on the instance.
      this.indeterminate = false;
      this._setChecked(!before);
      return () => {
        this._setChecked(before);
        this.indeterminate = was;
        if (other) other._setChecked(true);
      };
    }
    _activate(event, changed) {
      if (changed && this.isConnected) notify(this);
      if (this.type === "submit") this.form?.requestSubmit(this);
    }
  }
  reflect(HTMLInputElement, "accept min max step pattern defaultValue:value");
  reflect(HTMLInputElement, "defaultChecked:checked", true);
  HTMLInputElement.prototype.indeterminate = false;
  class HTMLTextAreaElement extends FormField {
    get value() {
      return this._value ?? this.defaultValue;
    }
    set value(v) {
      this._value = String(v ?? "").replace(/\r\n?/g, "\n");
      this._start = this._end = this._value.length;
    }
    get defaultValue() {
      return this.textContent;
    }
    set defaultValue(v) {
      this.textContent = v;
    }
  }
  for (const ctor of [HTMLInputElement, HTMLTextAreaElement]) {
    Object.defineProperties(ctor.prototype, {
      selectionStart: {
        get() {
          return this._start ?? 0;
        },
        set(v) {
          this.setSelectionRange(v, Math.max(v, this.selectionEnd));
        },
      },
      selectionEnd: {
        get() {
          return this._end ?? 0;
        },
        set(v) {
          this.setSelectionRange(this.selectionStart, v);
        },
      },
      setSelectionRange: {
        value: function (a, b, d) {
          this._end = Math.max(0, Math.min(b, this.value.length));
          this._start = Math.min(this._end, Math.max(0, a));
          this.selectionDirection = d || "none";
        },
      },
      select: {
        value: function () {
          this.setSelectionRange(0, this.value.length);
        },
      },
    });
  }
  class HTMLButtonElement extends FormField {
    get type() {
      return this.getAttribute("type") || "submit";
    }
    set type(v) {
      this.setAttribute("type", v);
    }
    _activate() {
      if (!this.disabled && this.type === "submit")
        this.form?.requestSubmit(this);
    }
  }
  reflect(HTMLButtonElement, "value");
  class HTMLFormElement extends HTMLElement {
    get elements() {
      return live(this, () =>
        Array.from(
          this.querySelectorAll(
            "input,button,textarea,select,fieldset,output,object",
          ),
        ),
      );
    }
    checkValidity() {
      return Array.from(this.elements).every(
        (el) => el.checkValidity?.() !== false,
      );
    }
    requestSubmit(submitter = null) {
      if (this.noValidate || this.checkValidity())
        this.dispatchEvent(
          new w.SubmitEvent("submit", {
            bubbles: true,
            cancelable: true,
            submitter,
          }),
        );
    }
    reset() {
      if (
        this.dispatchEvent(
          new w.Event("reset", { bubbles: true, cancelable: true }),
        )
      )
        for (const el of this.elements)
          el._value = el._checked = el._selected = undefined;
    }
  }
  reflect(HTMLFormElement, "name method action target");
  reflect(HTMLFormElement, "noValidate", true);
  class HTMLLabelElement extends HTMLElement {
    get control() {
      return this.hasAttribute("for")
        ? this.ownerDocument.getElementById(this.htmlFor)
        : this.querySelector("input:not([type=hidden]),select,textarea,button");
    }
    _activate(event) {
      const field = this.control;
      if (field && !field.disabled && !field.contains(event.target))
        field.click();
    }
  }
  reflect(HTMLLabelElement, "htmlFor:for");
  class HTMLOptionElement extends HTMLElement {
    get value() {
      return this.getAttribute("value") ?? this.textContent.trim();
    }
    set value(v) {
      this.setAttribute("value", v);
    }
    get selected() {
      if (this._selected !== undefined || this.defaultSelected)
        return this._selected ?? true;
      const select = this.closest("select");
      if (!select || select.multiple || select._empty) return false;
      const opts = [...select.options];
      return (
        !opts.some((o) => o._selected ?? o.defaultSelected) &&
        opts.find((o) => !o.disabled) === this
      );
    }
    set selected(v) {
      this.ownerDocument._version++;
      this._selected = !!v;
      const parent = this.closest("select");
      if (v && parent && !parent.multiple)
        for (const o of parent.options) if (o !== this) o._selected = false;
    }
    get text() {
      return this.textContent;
    }
  }
  reflect(HTMLOptionElement, "defaultSelected:selected disabled", true);
  class HTMLSelectElement extends FormField {
    get type() {
      return this.multiple ? "select-multiple" : "select-one";
    }
    get options() {
      return this.getElementsByTagName("option");
    }
    get selectedIndex() {
      return [...this.options].findIndex((o) => o.selected);
    }
    set selectedIndex(i) {
      this.ownerDocument._version++;
      this._empty = i < 0;
      let pos = 0;
      for (const o of this.options) o._selected = pos++ === i;
    }
    get value() {
      return this.options[this.selectedIndex]?.value ?? "";
    }
    set value(v) {
      this.selectedIndex = [...this.options].findIndex(
        (n) => n.value === String(v),
      );
    }
    get selectedOptions() {
      return live(this, () => [...this.options].filter((n) => n.selected));
    }
  }
  class HTMLCanvasElement extends HTMLElement {
    getContext() {
      return null;
    }
  }
  class HTMLDialogElement extends HTMLElement {}
  reflect(HTMLDialogElement, "open", true);
  class HTMLStyleElement extends HTMLElement {
    get sheet() {
      return this.isConnected ? w._sheet(this) : null;
    }
  }
  class HTMLImageElement extends HTMLElement {
    get complete() {
      return !this.src;
    }
  }
  reflect(HTMLImageElement, "alt loading sizes srcset");
  class HTMLAnchorElement extends HTMLElement {
    get origin() {
      try {
        return new URL(this.href).origin;
      } catch {
        return "";
      }
    }
  }
  reflect(HTMLAnchorElement, "target rel download");
  for (const [ctor, key] of [
    [HTMLAnchorElement, "href"],
    [HTMLImageElement, "src"],
  ]) {
    Object.defineProperty(ctor.prototype, key, {
      get() {
        const val = this.getAttribute(key);
        if (val === null) return "";
        try {
          return new URL(val, this.baseURI).href;
        } catch {
          return val;
        }
      },
      set(v) {
        this.setAttribute(key, v);
      },
      configurable: true,
    });
  }
  for (const key of [
    "protocol",
    "host",
    "hostname",
    "port",
    "pathname",
    "search",
    "hash",
  ])
    Object.defineProperty(HTMLAnchorElement.prototype, key, {
      get() {
        try {
          return new URL(this.href)[key];
        } catch {
          return "";
        }
      },
      set(v) {
        const url = new URL(this.href);
        url[key] = v;
        this.href = url.href;
      },
    });
  const map = {
    input: HTMLInputElement,
    textarea: HTMLTextAreaElement,
    form: HTMLFormElement,
    button: HTMLButtonElement,
    label: HTMLLabelElement,
    select: HTMLSelectElement,
    option: HTMLOptionElement,
    canvas: HTMLCanvasElement,
    dialog: HTMLDialogElement,
    style: HTMLStyleElement,
    img: HTMLImageElement,
    a: HTMLAnchorElement,
  };
  for (const spec of "div:Div span:Span p:Paragraph iframe:IFrame frame:Frame body:Body head:Head html:Html link:Link script:Script table:Table tr:TableRow td:TableCell template:Template ul:UList ol:OList li:LI video:Video audio:Audio summary:Summary details:Details fieldset:FieldSet progress:Progress".split(
    " ",
  )) {
    const [tag, key] = spec.split(":");
    map[tag] = class extends HTMLElement {};
    Object.defineProperty(map[tag], "name", {
      value: "HTML" + key + "Element",
    });
  }
  reflect(map.details, "open", true);
  map.summary.prototype._activate = function () {
    const el = this.parentElement;
    if (el?.localName === "details" && el.querySelector("summary") === this)
      el.open = !el.open;
  };
  reflect(map.fieldset, "disabled", true);
  reflect(map.link, "rel href media");
  reflect(map.script, "src type");
  for (const klass of Object.values(map)) w[klass.name] = klass;
  Object.assign(w, {
    Element,
    HTMLElement,
    SVGElement,
    SVGSVGElement,
    MathMLElement,
    DOMTokenList,
    Attr,
    NamedNodeMap,
  });
  return function create(doc, ns, name) {
    let cls =
      ns === HTML
        ? Object.hasOwn(map, name)
          ? map[name]
          : HTMLElement
        : ns === SVG
          ? name === "svg"
            ? SVGSVGElement
            : SVGElement
          : ns === "http://www.w3.org/1998/Math/MathML"
            ? MathMLElement
            : Element;
    return new cls(doc, name, ns);
  };
};
