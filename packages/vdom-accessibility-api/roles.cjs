"use strict";

// Only element semantics are stored here. Testing Library owns its role
// selectors and its filtering for checked, selected, pressed and level.
const defaults = new Map();
function group(role, tags) {
  for (const tag of tags.split(" ")) defaults.set(tag, role);
}
for (const tag of "article button dialog figure form legend main math option table".split(
  " ",
))
  group(tag, tag);
group("heading", "h1 h2 h3 h4 h5 h6");
group("rowgroup", "thead tbody tfoot");
group("group", "details fieldset optgroup");
group("list", "ol ul menu");
group("button", "summary");
group("listitem", "li");
group("row", "tr");
group("cell", "td");
group("columnheader", "th");
group("navigation", "nav");
group("banner", "header");
group("contentinfo", "footer");
group("separator", "hr");
group("complementary", "aside");
group("region", "section");
group("document", "html");
group("progressbar", "progress");
group("listbox", "datalist");
group("status", "output");
group("textbox", "textarea");
group("term", "dt");
group("definition", "dd");

function inputRole(node) {
  switch (node.type) {
    case "text":
    case "email":
    case "url":
    case "tel":
    case "search":
      if (node.hasAttribute("list")) return "combobox";
      return node.type === "search" ? "searchbox" : "textbox";
    case "button":
    case "image":
    case "reset":
    case "submit":
      return "button";
    case "checkbox":
    case "radio":
      return node.type;
    case "number":
      return "spinbutton";
    case "range":
      return "slider";
    default:
      return null;
  }
}

function implicit(el) {
  switch (el.localName) {
    case "input":
      return inputRole(el);
    case "select":
      return el.multiple || el.size > 1 ? "listbox" : "combobox";
    case "a":
    case "area":
    case "link":
      return el.hasAttribute("href") ? "link" : null;
    case "img":
      return el.getAttribute("alt") === "" &&
        !el.hasAttribute("aria-label") &&
        !el.hasAttribute("aria-labelledby")
        ? "presentation"
        : "img";
    default:
      return defaults.get(el.localName) ?? null;
  }
}

function getRole(el) {
  const attr = el.getAttribute("role")?.trim();
  if (!attr) return implicit(el);
  const token = attr.split(/\s+/, 1)[0];
  if (
    (token === "none" || token === "presentation") &&
    (el.hasAttribute("aria-label") || el.hasAttribute("aria-labelledby"))
  )
    return implicit(el);
  return token;
}
const controls = new Set(
  "button fieldset input optgroup option select textarea".split(" "),
);
function isDisabled(el) {
  return (
    el.getAttribute("aria-disabled") === "true" ||
    (controls.has(el.localName) && el.hasAttribute("disabled"))
  );
}
module.exports = { getRole, isDisabled };
