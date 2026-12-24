"use strict";
const { scan, Token } = require("./scan.cjs");
const languages = Object.create(null);
for (const group of [
  "javascript js",
  "typescript ts",
  "jsx",
  "tsx",
  "markup html xml svg",
  "css",
  "json webmanifest",
  "bash sh shell",
  "diff",
  "plain text plaintext txt",
]) {
  const labels = group.split(" ");
  const grammar = Object.freeze({ name: labels[0] });
  for (const alias of labels) languages[alias] = grammar;
}
Object.freeze(languages);
function tokenize(text, grammar) {
  if (typeof text !== "string") throw TypeError("Expected code as text");
  if (!grammar || languages[grammar.name] !== grammar)
    throw TypeError("Expected a supported grammar");
  return grammar.name === "plain" ? [text] : scan(text, grammar.name);
}
function escape(s) {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
}
function classes(token) {
  const a = token.alias;
  return (
    "token " +
    token.type +
    (a ? " " + (Array.isArray(a) ? a.join(" ") : a) : "")
  );
}
function html(part) {
  if (typeof part === "string") return escape(part);
  if (Array.isArray(part)) {
    let result = "";
    for (const token of part) result += html(token);
    return result;
  }
  const title = part.type === "entity" ? ' title="' + part.content + '"' : "";
  return (
    '<span class="' +
    classes(part) +
    '"' +
    title +
    ">" +
    html(part.content) +
    "</span>"
  );
}
function highlight(text, grammar, language) {
  return html(tokenize(text, grammar));
}
function populate(parent, part, doc) {
  if (typeof part === "string") {
    if (part) parent.appendChild(doc.createTextNode(part));
    return;
  }
  if (Array.isArray(part)) {
    for (const child of part) populate(parent, child, doc);
    return;
  }
  const span = doc.createElement("span");
  span.className = classes(part);
  if (part.type === "entity") span.title = part.content;
  populate(span, part.content, doc);
  parent.appendChild(span);
}
function detect(node) {
  for (; node; node = node.parentElement) {
    const label = /(?:^|\s)lang(?:uage)?-([\w-]+)/i.exec(node.className);
    if (label) return label[1].toLowerCase();
  }
  return "none";
}
function label(element, lang) {
  const name = "language-" + lang;
  for (const item of Array.from(element.classList))
    if (item !== name && /^lang(?:uage)?-/i.test(item))
      element.classList.remove(item);
  if (!element.classList.contains(name)) element.classList.add(name);
}
function highlightElement(element, async = false, callback) {
  const lang = detect(element),
    parent = element.parentElement;
  label(element, lang);
  if (parent?.nodeName === "PRE") {
    label(parent, lang);
    if (!parent.hasAttribute("tabindex")) parent.setAttribute("tabindex", "0");
  }
  const text = element.textContent || "",
    doc = element.ownerDocument,
    fragment = doc.createDocumentFragment();
  populate(fragment, tokenize(text, languages[lang] || languages.plain), doc);
  element.replaceChildren(fragment);
  callback?.call(element);
}
module.exports = { languages, Token, tokenize, highlight, highlightElement };
