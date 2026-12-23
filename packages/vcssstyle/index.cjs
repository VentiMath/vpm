"use strict";
const { parse } = require("vcss-tree");
const { prepare, properties, shorthands, compress } = require("./values.cjs");
const parents = new Map();
for (const [group, keys] of shorthands)
  for (const key of keys) parents.set(key, group);
const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
function property(name) {
  if (name.startsWith("--")) return name;
  const key = name.toLowerCase();
  return /^-webkit-flex(?:-grow|-shrink|-basis)?$/.test(key)
    ? key.slice(8)
    : key;
}

class CSSStyleDeclaration {
  #values = new Map();
  #groups = new Map();
  #onChange;
  #batch = false;
  #snapshot = "";
  constructor(onChange) {
    if (typeof onChange === "function") this.#onChange = onChange;
  }
  get length() {
    return this.#values.size;
  }
  item(i) {
    return this[Number(i)] ?? "";
  }
  get parentRule() {
    return undefined;
  }
  get cssFloat() {
    return this.getPropertyValue("float");
  }
  set cssFloat(value) {
    this.setProperty("float", value);
  }
  get cssText() {
    if (this.#snapshot !== null) return this.#snapshot;
    const hidden = new Set();
    for (const keys of this.#groups.values())
      for (const name of keys) hidden.add(name);
    // Prefer width/style/color over redundant per-side shorthands.
    for (const [key, keys] of this.#groups) {
      if (
        /^border-(top|right|bottom|left)$/.test(key) &&
        keys.every((name) => this.#groups.has(parents.get(name)))
      )
        hidden.add(key);
    }
    let text = "";
    for (const [name, entry] of this.#values) {
      if (hidden.has(name)) continue;
      if (text) text += " ";
      text +=
        name + ": " + entry.value + (entry.priority ? " !important" : "") + ";";
    }
    this.#snapshot = text;
    return text;
  }
  set cssText(text) {
    const list = parse(String(text ?? ""), {
      context: "declarationList",
      parseValue: false,
    });
    const before = this.cssText;
    for (let i = 0; i < this.length; i++) delete this[i];
    this.#values.clear();
    this.#groups.clear();
    this.#snapshot = "";
    this.#batch = true;
    try {
      for (const d of list.children)
        if (d.type === "Declaration")
          this.setProperty(
            d.property,
            d.value.value,
            d.important ? "important" : "",
          );
    } finally {
      this.#batch = false;
    }
    if (this.#onChange && before !== this.cssText) this.#onChange(this.cssText);
  }
  getPropertyValue(name) {
    return this.#values.get(name)?.value ?? "";
  }
  getPropertyPriority(name) {
    return this.#values.get(name)?.priority ?? "";
  }
  #store(name, value, priority) {
    if (!this.#values.has(name)) this[this.length] = name;
    this.#values.set(name, { value, priority });
    this.#snapshot = null;
  }
  #erase(name) {
    if (!this.#values.delete(name)) return;
    this.#groups.delete(name);
    let i = 0;
    while (i < this.length && this[i] !== name) i++;
    for (; i < this.length; i++) this[i] = this[i + 1];
    delete this[this.length];
    this.#snapshot = null;
  }
  #unlink(name) {
    for (const [key, fields] of this.#groups)
      if (fields.includes(name)) {
        this.#erase(key);
        this.#unlink(key);
      }
  }
  #clearFields(key) {
    const members = this.#groups.get(key);
    if (!members) return;
    this.#groups.delete(key);
    for (const part of members) {
      this.#unlink(part);
      this.#erase(part);
    }
  }
  removeProperty(name) {
    const old = this.getPropertyValue(name);
    if (!old) return "";
    this.#unlink(name);
    this.#erase(name);
    if (!this.#batch) this.#onChange?.(this.cssText);
    return old;
  }
  setProperty(name, input, priority = "") {
    const key = property(String(name));
    if (!key.startsWith("--") && !properties.has(key)) return;
    const value = input == null ? "" : String(input).trim();
    if (!value) {
      this.#clearFields(key);
      this.removeProperty(key);
      return;
    }
    const plan = prepare(key, value);
    if (!plan) return;
    const important =
      String(priority).toLowerCase() === "important" ? "important" : "";
    const old = this.#values.get(key);
    if (old && old.value === plan.value && old.priority === important) return;
    this.#unlink(key);
    if (plan.fields) {
      for (const [name] of plan.fields) this.#unlink(name);
      if (plan.groups)
        for (const [name, members] of plan.groups)
          this.#groups.set(name, members);
      for (const [name, part] of plan.fields)
        this.#store(name, part, important);
      this.#groups.set(
        key,
        plan.fields.map(([name]) => name),
      );
    } else this.#clearFields(key);
    this.#store(key, plan.value, important);
    if (plan.groups) {
      this.#store("border-image", "none", important);
      this.#groups.get(key).push("border-image");
    }
    const parent = parents.get(key);
    if (parent) {
      const keys = shorthands.get(parent);
      if (
        keys.every(
          (k) =>
            this.#values.has(k) && this.getPropertyPriority(k) === important,
        )
      ) {
        const text = compress(keys.map((k) => this.getPropertyValue(k)));
        this.#store(parent, text, important);
        this.#groups.set(parent, keys);
      }
    }
    if (!this.#batch) this.#onChange?.(this.cssText);
  }
}
for (const key of properties) {
  const names = [key, camel(key)];
  if (key.startsWith("-webkit-")) names.push("webkit" + camel(key).slice(6));
  const descriptor = {
    get() {
      return this.getPropertyValue(property(key));
    },
    set(value) {
      this.setProperty(key, value);
    },
    enumerable: true,
    configurable: true,
  };
  for (const n of new Set(names))
    Object.defineProperty(CSSStyleDeclaration.prototype, n, descriptor);
}
exports.CSSStyleDeclaration = CSSStyleDeclaration;
