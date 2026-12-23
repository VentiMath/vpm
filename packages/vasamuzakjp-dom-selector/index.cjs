"use strict";
const { parse } = require("vcss-tree");
const engine = require("vasamuzakjp-nwsapi");
const { firstStrong } = require("vbidi-js")();

function dirAttribute(el) {
  return el.getAttribute("dir")?.toLowerCase();
}
// Read eligible text in tree order. A subtree with its own direction is
// independent of its surrounding paragraph. Never serialize the whole DOM.
function autoDirection(root) {
  if (root.localName === "textarea" || root.localName === "input")
    return firstStrong(root.value || "");
  let node = root.firstChild;
  while (node) {
    if (node.nodeType === 3) {
      const signal = firstStrong(node.data);
      if (signal !== null) return signal;
    } else if (
      node.nodeType === 1 &&
      node.firstChild &&
      !/^(?:bdi|script|style|textarea)$/.test(node.localName) &&
      !/^(?:ltr|rtl|auto)$/.test(dirAttribute(node))
    ) {
      node = node.firstChild;
      continue;
    }
    while (node !== root && !node.nextSibling) node = node.parentNode;
    if (node === root) break;
    node = node.nextSibling;
  }
  return null;
}
function direction(el) {
  for (let at = el; at; at = at.parentElement || at.parentNode?.host) {
    const dir = dirAttribute(at);
    if (dir === "ltr" || dir === "rtl") return dir;
    if (dir === "auto" || at.localName === "bdi")
      return autoDirection(at) === 1 ? "rtl" : "ltr";
    if (at.localName === "input" && at.type === "tel") return "ltr";
  }
  return "ltr";
}
function language(el, words) {
  for (let at = el; at; at = at.parentElement) {
    const tag = at.getAttribute("lang") ?? at.getAttribute("xml:lang");
    if (tag !== null) {
      const lower = tag.toLowerCase();
      return words.some((q) =>
        q === "*" ? !!tag : lower === q || lower.startsWith(q + "-"),
      );
    }
  }
  return false;
}
function focused(el) {
  return (
    el.ownerDocument.activeElement === el &&
    (el !== el.ownerDocument.body ||
      el.hasAttribute("tabindex") ||
      el.isContentEditable === true)
  );
}
function valid(el, expected) {
  if (el.localName === "form" || el.localName === "fieldset") {
    for (const field of el.elements)
      if (field.willValidate && !field.validity.valid) return !expected;
    return expected;
  }
  return !!el.willValidate && el.validity?.valid === expected;
}
// Track the last input modality once per window. Detached targets must
// not be kept alive by a long-running test document.
const interaction = new WeakMap();
function track(win) {
  if (!win?.addEventListener) return { keyboard: true, down: false };
  let state = interaction.get(win);
  if (state) return state;
  state = { keyboard: true, down: false };
  interaction.set(win, state);
  function update(e) {
    const type = e.type;
    // A scripted focus transfer without intervening keyboard input is
    // distinct from entering a document or moving with a navigation key.
    if (type === "focusin") {
      const previous = state.target?.deref();
      if (!previous) state.keyboard = !e.relatedTarget;
      else if (!state.tab) {
        const transferring =
          previous === e.relatedTarget && e.relatedTarget !== e.target;
        // Escape restores the focus cue of the control that opened the dialog.
        state.keyboard =
          transferring && (!state.escape || state.enteredByKeyboard);
      }
      state.enteredByKeyboard = state.keyboard;
      return;
    }
    state.target = new WeakRef(e.target);
    state.keyboard = type === "keydown" || type === "keyup";
    state.escape = type === "keydown" && e.key === "Escape";
    state.tab = type === "keydown" && e.key === "Tab";
    state.down = type === "mousedown" && e.buttons === 1;
    state.hover = !type.startsWith("key") && type !== "mouseout";
  }
  for (const name of [
    "mouseover",
    "mouseout",
    "mousedown",
    "mouseup",
    "click",
    "keydown",
    "keyup",
    "focusin",
  ])
    win.addEventListener(name, update, true);
  return state;
}
function pseudo(state, key, part) {
  const args = part.children;
  if (key === "dir" && args?.length === 1) {
    const word = args[0].name?.toLowerCase();
    return (el) => direction(el) === word;
  }
  if (key === "lang" && args?.length) {
    const words = args.map((arg) => (arg.value ?? arg.name).toLowerCase());
    return (el) => language(el, words);
  }
  if (key.startsWith("::")) {
    if (
      !/^::(?:before|after|marker|first-line|first-letter|backdrop|selection|placeholder|file-selector-button|-webkit-.+)$/.test(
        key,
      )
    )
      throw new SyntaxError("Unsupported pseudo-element " + key);
    return () => false;
  }
  if (args) return;
  switch (key) {
    case "hover":
      return (el) => {
        const target = state.hover && state.target?.deref();
        return !!target && (target === el || el.contains(target));
      };
    case "active":
      return (el) => {
        const target = state.down && state.target?.deref();
        return !!target && (el === target || el.contains(target));
      };
    case "focus":
      return focused;
    case "focus-visible":
      return (el) =>
        focused(el) &&
        ((state.keyboard && (!state.tab || state.target?.deref() !== el)) ||
          (el.localName === "input" &&
            !/^(?:button|submit|radio|checkbox|reset|image|range|color|file)$/.test(
              el.type,
            )) ||
          el.localName === "textarea" ||
          el.isContentEditable === true);
    case "valid":
    case "invalid":
      return (el) => valid(el, key === "valid");
    case "indeterminate":
      return (el) =>
        el.localName === "input" &&
        el.type === "checkbox" &&
        el.indeterminate === true;
    case "placeholder-shown":
      return (el) =>
        (el.localName === "input" || el.localName === "textarea") &&
        el.hasAttribute("placeholder") &&
        !el.value;
    // An open dialog may be non-modal. jsdom 27 has no top layer.
    case "modal":
      return (el) => el.ownerDocument.fullscreenElement === el;
    case "autofill":
    case "-webkit-autofill":
    case "popover-open":
      return () => false;
  }
}
function nodeFor(node, idl, tree) {
  const result = idl?.wrapperForImpl(node) ?? node;
  if (
    result?.nodeType === 1 ||
    (tree && (result?.nodeType === 9 || result?.nodeType === 11))
  )
    return result;
  throw new TypeError(
    tree ? "Expected a DOM query root" : "Expected an element",
  );
}
class DOMSelector {
  constructor(win, document, options = {}) {
    const idl = options.idlUtils;
    const Exception = win.DOMException ?? globalThis.DOMException;
    const state = track(win);
    const resolvePseudo = (key, part) => pseudo(state, key, part);
    const matcher = engine({
      document,
      DOMException: Exception,
      resolvePseudo,
    });
    const rules = new Map();
    function prepare(selector) {
      const ast = parse(selector, { context: "selectorList" });
      let pseudoElement = "";
      // CSS style lookup needs the originating element of a pseudo-element.
      // Normal DOM queries can never return a pseudo-element.
      const test = matcher.compile(ast, (key, part) => {
        if (key === "-ms-input-placeholder")
          return () => {
            throw new SyntaxError("Unsupported pseudo-class :" + key);
          };
        if (!key.startsWith("::")) return resolvePseudo(key, part);
        pseudoElement += key;
        return () => true;
      });
      const rule = { ast, test, pseudoElement: pseudoElement || null };
      if (selector.length <= 2048) {
        if (rules.size >= 1024) rules.delete(rules.keys().next().value);
        rules.set(selector, rule);
      }
      return rule;
    }
    function fail(err, opts, fallback) {
      if (err instanceof SyntaxError)
        err = new Exception(err.message, "SyntaxError");
      if (opts?.warn) win.console?.warn(err.message);
      if (!opts?.noexcept) throw err;
      return fallback;
    }
    this.check = (selector, node, opts) => {
      try {
        const el = nodeFor(node, idl, false);
        if (typeof selector !== "string") selector = String(selector);
        const rule = rules.get(selector) ?? prepare(selector);
        const match = rule.test(el, el);
        return {
          match,
          ast:
            match || rule.pseudoElement || opts?.requireAst ? rule.ast : null,
          pseudoElement: rule.pseudoElement,
        };
      } catch (err) {
        return fail(err, opts, {
          match: false,
          ast: null,
          pseudoElement: null,
        });
      }
    };
    function query(method, tree, many = false) {
      return (selector, node, opts) => {
        try {
          return matcher[method](selector, nodeFor(node, idl, tree));
        } catch (err) {
          return fail(err, opts, many ? [] : method === "match" ? false : null);
        }
      };
    }
    this.matches = query("match", false);
    this.closest = query("closest", false);
    this.querySelector = query("first", true);
    this.querySelectorAll = query("select", true, true);
    // jsdom calls clear on every mutation. Both caches contain syntax only.
    this.clear = () => {};
  }
}
module.exports = { DOMSelector };
