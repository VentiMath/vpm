"use strict";
const { codes, enabled, paint } = require("./styles.cjs");
const palette = { enabled: enabled() };
class Chain {
  #styles;
  #prefix;
  #suffix;
  constructor(style) {
    this.#styles = [style];
    this.#prefix = style.on;
    this.#suffix = style.off;
  }
  apply(style, value) {
    if (!this.#styles.includes(style)) {
      this.#styles.push(style);
      this.#prefix += style.on;
      this.#suffix += style.off;
    }
    if (value === undefined) return this;
    let text = "" + value;
    if (!palette.enabled) return text;
    if (text.includes("\x1b[")) {
      for (const active of this.#styles)
        if (text.includes(active.off))
          text = text.replaceAll(active.off, active.resume);
    }
    return this.#prefix + text + this.#suffix;
  }
}
for (const [name, style] of Object.entries(codes)) {
  palette[name] = (value) => {
    if (value === undefined) return new Chain(style);
    const text = typeof value === "string" ? value : "" + value;
    return palette.enabled ? paint(style, text) : text;
  };
  Chain.prototype[name] = function (value) {
    return this.apply(style, value);
  };
}
module.exports = palette;
