"use strict";
const css = require("vacemir-cssom");
const { CSSStyleDeclaration } = require("vcssstyle");
const escape = require("vcss-escape/pure");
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
  Object.assign(win, css, { CSSStyleDeclaration, CSS: { escape } });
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
  function cascade(el, rules, value, axes) {
    for (const rule of rules) {
      if (rule.selectorText && rule.style) {
        // Only these selectors can affect the inherited axes. Avoid doing
        // a full stylesheet match at every ancestor of a scroll region.
        if (axes && (rule.style.writingMode || rule.style.direction))
          axes.push(rule);
        if (win._selectors().matches(rule.selectorText, el, { noexcept: true }))
          apply(value, rule.style);
      } else if (
        rule.cssRules &&
        rule.media &&
        /^(screen|all)$/.test(rule.media.mediaText)
      )
        cascade(el, rule.cssRules, value, axes);
    }
  }
  // Scrollable regions need physical axes even when neither property is
  // specified. Walk the live ancestor chain once for both inherited values.
  function axes(el, result, rules) {
    let mode, direction;
    for (
      let node = el;
      node && (!mode || !direction);
      node = node.parentElement
    ) {
      let declaration;
      if (node === el) declaration = result;
      else if (rules?.length) {
        declaration = new CSSStyleDeclaration();
        cascade(node, rules, declaration);
        if (node.hasAttribute("style")) apply(declaration, node.style);
      } else if (node.hasAttribute("style")) declaration = node.style;
      if (!mode) {
        const value = declaration?.writingMode;
        if (value === "tb" || value === "tb-rl") mode = "vertical-rl";
        else if (
          value &&
          (value === "initial" || /^(lr|rl)(-tb)?$/.test(value))
        )
          mode = "horizontal-tb";
        else if (value && !/^(inherit|unset|revert|revert-layer)$/.test(value))
          mode = value;
      }
      if (!direction) {
        const value = declaration?.direction;
        if (value === "initial") direction = "ltr";
        else if (value === "rtl" || value === "ltr") direction = value;
        else if (!value || value === "revert" || value === "revert-layer") {
          const attr = node.getAttribute("dir")?.toLowerCase();
          if (attr === "rtl" || attr === "ltr") direction = attr;
        }
      }
    }
    result.writingMode = mode || "horizontal-tb";
    result.direction = direction || "ltr";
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
    const sheets = win._sheets(el.ownerDocument);
    const axisRules = sheets.length ? [] : null;
    for (const sheet of sheets) cascade(el, sheet.cssRules, result, axisRules);
    if (el.hasAttribute("style")) apply(result, el.style);
    for (const key of [
      "visibility",
      "pointer-events",
      "color",
      "cursor",
      "font-family",
      "font-size",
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
    axes(el, result, axisRules);
    return result;
  };
};
