"use strict";
const css = require("vacemir-cssom");
const { CSSStyleDeclaration } = require("vcssstyle");
const defaults = new Map();
for (const [display, tags] of Object.entries({
  block:
    "html body div section header footer nav main article h1 h2 h3 h4 h5 h6 p form fieldset aside pre hr ul ol dl dt dd dialog address details figure blockquote",
  none: "head template style script link title meta noscript base",
  "inline-block": "button textarea input select",
  table: "table",
  "table-cell": "td th",
  "table-row": "tr",
  "table-row-group": "tbody",
  "list-item": "li",
}))
  for (const name of tags.split(" ")) defaults.set(name, display);
module.exports = function styles(win) {
  Object.assign(win, css, { CSSStyleDeclaration });
  const sheets = new WeakMap();
  let stamp = -1,
    styles = [];
  win._sheet = (el) => {
    const source = el.textContent,
      prev = sheets.get(el);
    if (prev?.source === source) return prev.sheet;
    let sheet;
    try {
      sheet = css.parse(source);
    } catch {
      sheet = new css.CSSStyleSheet();
    }
    sheets.set(el, { source, sheet });
    return sheet;
  };
  win._sheets = (doc) => {
    if (doc._version !== stamp) {
      styles = [...doc.getElementsByTagName("style")]
        .map((el) => el.sheet)
        .filter(Boolean);
      stamp = doc._version;
    }
    return styles;
  };
  function apply(target, declaration) {
    for (let i = 0; i < declaration.length; i++) {
      const key = declaration[i],
        priority = declaration.getPropertyPriority(key);
      if (priority || !target.getPropertyPriority(key))
        target.setProperty(key, declaration.getPropertyValue(key), priority);
    }
  }
  function cascade(el, rules, value) {
    for (const rule of rules) {
      if (rule.selectorText && rule.style) {
        if (win._selectors().matches(rule.selectorText, el, { noexcept: true }))
          apply(value, rule.style);
      } else if (
        rule.cssRules &&
        rule.media &&
        /^(screen|all)$/.test(rule.media.mediaText)
      )
        cascade(el, rule.cssRules, value);
    }
  }
  win.getComputedStyle = (el) => {
    if (el?.nodeType !== 1) throw TypeError("Expected an Element");
    const result = new CSSStyleDeclaration();
    const display =
      el.hidden ||
      (el.hasAttribute("popover") && !el._popoverOpen) ||
      (el.localName === "dialog" && !el.open) ||
      (el.localName === "input" && el.type === "hidden")
        ? "none"
        : defaults.get(el.localName);
    if (display) result.display = display;
    result.visibility = "visible";
    result.pointerEvents = "auto";
    for (const sheet of win._sheets(el.ownerDocument))
      cascade(el, sheet.cssRules, result);
    if (el.hasAttribute("style")) apply(result, el.style);
    for (const key of [
      "visibility",
      "pointer-events",
      "color",
      "cursor",
      "font-family",
      "font-size",
      "direction",
    ]) {
      if (
        (key !== "visibility" &&
          key !== "pointer-events" &&
          result.getPropertyValue(key)) ||
        el._style?.getPropertyValue(key)
      )
        continue;
      for (let p = el.parentElement; p; p = p.parentElement) {
        const value =
          p._style?.getPropertyValue(key) ??
          (p.hasAttribute("style") ? p.style.getPropertyValue(key) : "");
        if (value) {
          result.setProperty(key, value);
          break;
        }
      }
    }
    return result;
  };
};
