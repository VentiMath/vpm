"use strict";
const { CSSStyleDeclaration } = require("vcssstyle");
const constructed = new WeakSet();
const realms = new WeakMap();
const sheetsByGlobal = new WeakMap();
function problem(owner, name, message) {
  const sheet = owner instanceof StyleSheet ? owner : owner.parentStyleSheet;
  const Exception = realms.get(sheet)?.DOMException ?? globalThis.DOMException;
  return new Exception(message, name);
}
class CSSRuleList extends Array {
  item(i) {
    return this[i] ?? null;
  }
}
class MediaList extends CSSRuleList {
  constructor() {
    super();
  }
  get mediaText() {
    return this.join(", ");
  }
  set mediaText(text) {
    this.length = 0;
    for (const q of splitCommas(String(text))) if (q) this.appendMedium(q);
  }
  appendMedium(q) {
    q = String(q).trim();
    if (q && !this.includes(q)) this.push(q);
  }
  deleteMedium(q) {
    const i = this.indexOf(q);
    if (i >= 0) this.splice(i, 1);
  }
  toString() {
    return this.mediaText;
  }
}
// A single cursor tracks the CSS block stack. Only punctuation outside
// strings, escapes and component values can terminate a rule or declaration.
function scan(text, emit) {
  let quote = "",
    start = 0,
    chunk = "",
    nest = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "\\") {
      i++;
      continue;
    }
    if (quote) {
      if (c === quote) quote = "";
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2);
      chunk += text.slice(start, i);
      if (end < 0) {
        start = text.length;
        break;
      }
      start = end + 2;
      i = end + 1;
      continue;
    }
    if (c === "(" || c === "[") nest++;
    else if (c === ")" || c === "]") {
      if (nest) nest--;
    } else if (!nest && (c === "{" || c === "}" || c === ";")) {
      emit((chunk + text.slice(start, i)).trim(), c);
      start = i + 1;
      chunk = "";
    }
  }
  const rest = (chunk + text.slice(start)).trim();
  if (rest) emit(rest, "");
}
function splitCommas(s) {
  let q = "",
    depth = 0,
    start = 0;
  const result = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "\\") {
      i++;
      continue;
    }
    if (q) {
      if (c === q) q = "";
      continue;
    }
    if (c === '"' || c === "'") q = c;
    else if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (c === "," && !depth) {
      result.push(s.slice(start, i).trim());
      start = i + 1;
    }
  }
  result.push(s.slice(start).trim());
  return result;
}
function commaSpace(s) {
  return s.includes(",")
    ? s.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\\.|,\s*/g, (x) =>
        x[0] === "," ? ", " : x,
      )
    : s;
}
function childrenText(head, rules, style) {
  const first = style?.cssText;
  if (!rules.length && style)
    return head + " { " + (first ? first + " " : "") + "}";
  let text = head + " {\n";
  if (first) text += "  " + first + "\n";
  for (const rule of rules) text += "  " + rule.cssText + "\n";
  return text + "}";
}
class CSSRule {
  parentRule = null;
  parentStyleSheet = null;
  get cssText() {
    return "";
  }
}
const types = [
  "UNKNOWN",
  "STYLE",
  "CHARSET",
  "IMPORT",
  "MEDIA",
  "FONT_FACE",
  "PAGE",
  "KEYFRAMES",
  "KEYFRAME",
  "MARGIN",
  "NAMESPACE",
  "COUNTER_STYLE",
  "SUPPORTS",
  "DOCUMENT",
  "FONT_FEATURE_VALUES",
  "VIEWPORT",
  "REGION_STYLE",
  "CONTAINER",
  "LAYER_BLOCK",
];
for (const [id, name] of [...types.entries(), [1002, "STARTING_STYLE"]]) {
  for (const target of [CSSRule, CSSRule.prototype])
    Object.defineProperty(target, name + "_RULE", {
      value: id,
      enumerable: true,
    });
}
class CSSGroupingRule extends CSSRule {
  cssRules = new CSSRuleList();
  insertRule(rule, index) {
    return insert(this, rule, index);
  }
  deleteRule(index) {
    remove(this, index);
  }
}
class CSSStyleRule extends CSSGroupingRule {
  selectorText = "";
  style = new CSSStyleDeclaration();
  get type() {
    return 1;
  }
  get cssText() {
    return childrenText(this.selectorText, this.cssRules, this.style);
  }
}
class CSSNestedDeclarations extends CSSRule {
  style = new CSSStyleDeclaration();
  get type() {
    return 0;
  }
  get cssText() {
    return this.style.cssText;
  }
}
class CSSConditionRule extends CSSGroupingRule {
  get conditionText() {
    return this.condition ?? "";
  }
  set conditionText(s) {
    this.condition = String(s);
  }
}
class CSSMediaRule extends CSSConditionRule {
  media = new MediaList();
  get type() {
    return 4;
  }
  get conditionText() {
    return this.media.mediaText;
  }
  set conditionText(s) {
    this.media.mediaText = s;
  }
  get cssText() {
    return childrenText("@media " + this.conditionText, this.cssRules);
  }
}
class CSSSupportsRule extends CSSConditionRule {
  get type() {
    return 12;
  }
  get cssText() {
    return childrenText("@supports " + this.conditionText, this.cssRules);
  }
}
class CSSContainerRule extends CSSConditionRule {
  get type() {
    return 17;
  }
  get containerName() {
    return this.conditionText.match(/^[-\w]+(?=\s)/)?.[0] ?? "";
  }
  get containerQuery() {
    return this.conditionText.slice(this.containerName.length).trim();
  }
  get cssText() {
    return childrenText("@container " + this.conditionText, this.cssRules);
  }
}
class CSSScopeRule extends CSSGroupingRule {
  start = null;
  end = null;
  get type() {
    return 0;
  }
  get cssText() {
    return childrenText(
      "@scope" +
        (this.start ? " (" + this.start + ")" : "") +
        (this.end ? " to (" + this.end + ")" : ""),
      this.cssRules,
    );
  }
}
class CSSLayerBlockRule extends CSSGroupingRule {
  name = "";
  get type() {
    return 18;
  }
  get cssText() {
    return childrenText(
      "@layer" + (this.name ? " " + this.name : ""),
      this.cssRules,
    );
  }
}
class CSSLayerStatementRule extends CSSRule {
  nameList = [];
  get type() {
    return 0;
  }
  get cssText() {
    return "@layer " + this.nameList.join(", ") + ";";
  }
}
class CSSStartingStyleRule extends CSSGroupingRule {
  get type() {
    return 1002;
  }
  get cssText() {
    return childrenText("@starting-style", this.cssRules);
  }
}
class CSSFontFaceRule extends CSSRule {
  style = new CSSStyleDeclaration();
  get type() {
    return 5;
  }
  get cssText() {
    return childrenText("@font-face", [], this.style);
  }
}
class CSSKeyframeRule extends CSSRule {
  keyText = "";
  style = new CSSStyleDeclaration();
  get type() {
    return 8;
  }
  get cssText() {
    return childrenText(this.keyText, [], this.style);
  }
}
const timeKey = (key) =>
  String(key)
    .trim()
    .toLowerCase()
    .split(/\s*,\s*/)
    .map((k) => (k === "from" ? "0%" : k === "to" ? "100%" : k))
    .join(",");
class CSSKeyframesRule extends CSSGroupingRule {
  name = "";
  prefix = "";
  get type() {
    return 7;
  }
  get cssText() {
    return childrenText(
      "@" + this.prefix + "keyframes " + this.name,
      this.cssRules,
    );
  }
  findRule(key) {
    const target = timeKey(key);
    return this.cssRules.findLast((r) => timeKey(r.keyText) === target) ?? null;
  }
  deleteRule(key) {
    const rule = this.findRule(key);
    if (rule) remove(this, this.cssRules.indexOf(rule));
  }
  appendRule(source) {
    const tmp = parse("@keyframes temp{" + source + "}").cssRules[0]?.cssRules;
    if (tmp?.length === 1) {
      attach(tmp[0], this);
      this.cssRules.push(tmp[0]);
    }
  }
}
const urlText = (s) => 'url("' + s.replace(/["\\]/g, "\\$&") + '")';
class CSSImportRule extends CSSRule {
  href = "";
  media = new MediaList();
  styleSheet = null;
  get type() {
    return 3;
  }
  get cssText() {
    return (
      "@import " +
      urlText(this.href) +
      (this.media.length ? " " + this.media.mediaText : "") +
      ";"
    );
  }
}
class CSSNamespaceRule extends CSSRule {
  prefix = "";
  namespaceURI = "";
  get type() {
    return 10;
  }
  get cssText() {
    return (
      "@namespace " +
      (this.prefix ? this.prefix + " " : "") +
      urlText(this.namespaceURI) +
      ";"
    );
  }
}
class StyleSheet {
  constructor(options = {}) {
    this.href = options.href ?? null;
    this.ownerNode = options.ownerNode ?? null;
    this.title = options.title ?? null;
    this.disabled = !!options.disabled;
    this.media = new MediaList();
    if (options.media) this.media.mediaText = options.media;
    this.parentStyleSheet = null;
  }
  get type() {
    return "text/css";
  }
}
class CSSStyleSheet extends StyleSheet {
  cssRules = new CSSRuleList();
  ownerRule = null;
  constructor(options = {}) {
    super(options);
    constructed.add(this);
  }
  get rules() {
    return this.cssRules;
  }
  insertRule(text, index) {
    return insert(this, text, index);
  }
  deleteRule(index) {
    remove(this, index);
  }
  removeRule(index) {
    this.deleteRule(index);
  }
  addRule(selector, body, index = this.cssRules.length) {
    this.insertRule(selector + "{" + body + "}", index);
    return -1;
  }
  replaceSync(text) {
    if (!constructed.has(this))
      throw problem(
        this,
        "NotAllowedError",
        "Only constructed sheets support replacement",
      );
    const rules = parse(text).cssRules;
    for (const previous of this.cssRules) attach(previous, null);
    this.cssRules.length = 0;
    for (const rule of rules)
      if (!(rule instanceof CSSImportRule)) {
        attach(rule, this);
        this.cssRules.push(rule);
      }
  }
  async replace(text) {
    this.replaceSync(text);
    return this;
  }
  toString() {
    let s = "";
    for (const r of this.cssRules) s += r.cssText + "\n";
    return s;
  }
}
function attach(rule, owner) {
  rule.parentRule = owner instanceof CSSRule ? owner : null;
  rule.parentStyleSheet = rule.parentRule ? owner.parentStyleSheet : owner;
  if (rule instanceof CSSImportRule && rule.styleSheet)
    rule.styleSheet.parentStyleSheet = rule.parentStyleSheet;
  if (rule.cssRules) for (const inner of rule.cssRules) attach(inner, rule);
}
function position(owner, i, limit) {
  const k = Number(i ?? 0);
  if (!Number.isInteger(k) || k < 0 || k >= limit)
    throw problem(owner, "IndexSizeError", "Rule index out of bounds");
  return k;
}
function remove(owner, index) {
  const list = owner.cssRules;
  const k = position(owner, index, list.length);
  attach(list.splice(k, 1)[0], null);
}
function insert(owner, text, index) {
  const list = owner.cssRules;
  const k = position(owner, index, list.length + 1);
  let bad = false;
  const parsed = parse(text, {}, () => {
    bad = true;
  });
  if (bad || parsed.cssRules.length !== 1)
    throw problem(owner, "SyntaxError", "Expected one rule");
  const rule = parsed.cssRules[0];
  if (rule instanceof CSSImportRule) {
    if (constructed.has(owner))
      throw problem(owner, "SyntaxError", "Constructed sheets cannot import");
    if (
      owner instanceof CSSRule ||
      list
        .slice(0, k)
        .some(
          (r) =>
            !(r instanceof CSSImportRule || r instanceof CSSLayerStatementRule),
        )
    )
      throw problem(owner, "HierarchyRequestError", "Invalid import position");
  } else if (
    list[k] instanceof CSSImportRule &&
    !(rule instanceof CSSLayerStatementRule)
  )
    throw problem(
      owner,
      "HierarchyRequestError",
      "Import must precede style rules",
    );
  attach(rule, owner);
  list.splice(k, 0, rule);
  return k;
}
function selectorText(text) {
  // Normalize only attribute operands. Strings inside a pseudo-class
  // or escaped brackets in class names are ordinary selector content.
  const head = commaSpace(text.replace(/[\t\r\n\f]+/g, " "));
  if (!head.includes("[")) return head;
  return head.replace(
    /\\.|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\[\s*([-\w:|]+?)\s*([~|^$*]?=)\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[-\w]+)(\s+[si])?\s*\]/gi,
    (whole, key, op, value, flag) => {
      if (!key) return whole;
      if (value[0] === "'")
        value = value
          .slice(1, -1)
          .replace(/\\.|"/g, (ch) => (ch === '"' ? '\\"' : ch));
      else if (value[0] === '"') value = value.slice(1, -1);
      return "[" + key + op + '"' + value + '"' + (flag || "") + "]";
    },
  );
}
function header(text, block, parent) {
  if (parent instanceof CSSKeyframesRule) {
    const rule = new CSSKeyframeRule();
    rule.keyText = text.replace(/\s*,\s*/g, ",");
    return rule;
  }
  if (!text.startsWith("@")) {
    if (!block || !text) return;
    const rule = new CSSStyleRule();
    rule.selectorText = selectorText(text);
    return rule;
  }
  const at = /^@([-\w]+)\s*([\s\S]*)$/.exec(text);
  if (!at) return;
  const name = at[1].toLowerCase(),
    data = at[2];
  if (!block) {
    if (name === "layer") {
      const r = new CSSLayerStatementRule();
      r.nameList = splitCommas(data);
      return r;
    }
    if (name === "import" || name === "namespace") {
      const m =
        /^(?:([-\w]+)\s+)?(?:url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)|"([^"]*)"|'([^']*)')\s*(.*)$/i.exec(
          data,
        );
      if (!m) return;
      const href = m[2] ?? m[3] ?? m[4] ?? m[5] ?? m[6];
      if (name === "namespace") {
        const r = new CSSNamespaceRule();
        r.prefix = m[1] || "";
        r.namespaceURI = href;
        return r;
      }
      const r = new CSSImportRule();
      r.href = href;
      r.media.mediaText = m[7];
      return r;
    }
    return;
  }
  switch (name) {
    case "media":
    case "container":
    case "supports": {
      const r =
        name === "media"
          ? new CSSMediaRule()
          : name === "supports"
            ? new CSSSupportsRule()
            : new CSSContainerRule();
      r.conditionText = commaSpace(
        data.replace(/(\(\s*[-\w]+)\s*:\s*/g, "$1: "),
      );
      return r;
    }
    case "scope": {
      const m = /^(?:\((.*?)\))?(?:\s*to\s*\((.*)\))?$/.exec(data);
      if (!m) return;
      const r = new CSSScopeRule();
      r.start = m[1] ?? null;
      r.end = m[2] ?? null;
      return r;
    }
    case "layer": {
      const r = new CSSLayerBlockRule();
      r.name = data;
      return r;
    }
    case "starting-style":
      return new CSSStartingStyleRule();
    case "font-face":
      return new CSSFontFaceRule();
    case "keyframes":
    case "-webkit-keyframes": {
      const r = new CSSKeyframesRule();
      r.name = data;
      r.prefix = name.slice(0, -9);
      return r;
    }
  }
}
function declaration(style, text) {
  const colon = text.indexOf(":");
  if (colon <= 0) return;
  const name = text.slice(0, colon).trim();
  let value = text.slice(colon + 1).trim();
  if (!value) return;
  const priority = /!\s*important$/i.exec(value);
  if (priority) value = value.slice(0, priority.index).trim();
  if (value) style.setProperty(name, value, priority ? "important" : "");
}
function parse(source, options = {}, onError) {
  if (typeof options === "function") {
    onError = options;
    options = {};
  }
  const Constructor = sheetsByGlobal.get(options.globalObject) ?? CSSStyleSheet;
  const sheet = new Constructor(options);
  constructed.delete(sheet);
  realms.set(sheet, options.globalObject);
  const stack = [sheet];
  let skip = 0;
  scan(String(source), (text, delimiter) => {
    const start = delimiter === "{",
      end = delimiter === "}";
    if (skip) {
      if (start) skip++;
      if (end) skip--;
      return;
    }
    const owner = stack.at(-1);
    if (start || text.startsWith("@")) {
      const rule = header(text, start, owner);
      if (rule && owner.cssRules) {
        attach(rule, owner);
        owner.cssRules.push(rule);
        if (start) {
          if (stack.length > 128)
            throw new RangeError("CSS rule nesting limit exceeded");
          stack.push(rule);
        }
      } else {
        onError?.(new SyntaxError("Unsupported or invalid rule"));
        if (start) skip = 1;
      }
    } else if (text) {
      if (owner.style) {
        let target = owner;
        if (owner.cssRules?.length) {
          target = owner.cssRules.at(-1);
          if (!(target instanceof CSSNestedDeclarations)) {
            target = new CSSNestedDeclarations();
            attach(target, owner);
            owner.cssRules.push(target);
          }
        }
        declaration(target.style, text);
      } else onError?.(new SyntaxError("Expected a CSS rule"));
    }
    if (end) {
      if (stack.length === 1)
        onError?.(new SyntaxError("Unexpected closing brace"));
      else stack.pop();
    }
  });
  return sheet;
}
function setup({ globalObject } = {}) {
  const Sheet =
    sheetsByGlobal.get(globalObject) ??
    class CSSStyleSheet extends api.CSSStyleSheet {
      constructor(options) {
        super(options);
        realms.set(this, globalObject);
      }
    };
  if (globalObject) sheetsByGlobal.set(globalObject, Sheet);
  return {
    ...api,
    CSSStyleSheet: Sheet,
    parse: (text, options, report) =>
      parse(text, { globalObject, ...options }, report),
  };
}
const api = {
  setup,
  parse,
  CSSStyleDeclaration,
  StyleSheet,
  MediaList,
  CSSStyleSheet,
  CSSRule,
  CSSRuleList,
  CSSGroupingRule,
  CSSNestedDeclarations,
  CSSStyleRule,
  CSSMediaRule,
  CSSImportRule,
  CSSConditionRule,
  CSSContainerRule,
  CSSScopeRule,
  CSSSupportsRule,
  CSSLayerBlockRule,
  CSSLayerStatementRule,
  CSSKeyframesRule,
  CSSKeyframeRule,
  CSSFontFaceRule,
  CSSNamespaceRule,
  CSSStartingStyleRule,
};
module.exports = api;
