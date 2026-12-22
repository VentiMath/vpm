"use strict";
// One source for both directions. Preserve the priority of roles that
// describe the same element in different document contexts.
const byRole = new Map();
const present = (name) => ({ name, constraints: ["set"] });
const absent = (name) => ({ name, constraints: ["undefined"] });
const type = (value) => ({ name: "type", value });
function bind(role, name, attributes, constraints) {
  const element = { name };
  if (attributes) {
    for (const attr of attributes) {
      if (attr.constraints) Object.freeze(attr.constraints);
      Object.freeze(attr);
    }
    element.attributes = Object.freeze(attributes);
  }
  if (constraints) element.constraints = Object.freeze(constraints);
  if (!byRole.has(role)) byRole.set(role, []);
  byRole.get(role).push(Object.freeze(element));
}
function tags(role, names) {
  for (const tag of names.split(" ")) bind(role, tag);
}

for (const same of "article blockquote caption code dialog figure main mark math meter option strong table time".split(
  " ",
))
  bind(same, same);
for (const [role, names] of Object.entries({
  definition: "dd",
  deletion: "del",
  document: "html",
  emphasis: "em",
  group: "details fieldset optgroup address",
  heading: "h1 h2 h3 h4 h5 h6",
  insertion: "ins",
  list: "menu ol ul",
  navigation: "nav",
  paragraph: "p",
  progressbar: "progress",
  row: "tr",
  rowgroup: "tbody tfoot thead",
  separator: "hr",
  status: "output",
  subscript: "sub",
  superscript: "sup",
  term: "dfn dt",
}))
  tags(role, names);

const body = "scoped to the body element",
  main = "scoped to the main element";
const nested = [
  "scoped to a sectioning content element",
  "scoped to a sectioning root element other than body",
];
bind("banner", "header", null, [body]);
bind("contentinfo", "footer", null, [body]);
bind("complementary", "aside", null, [body, main]);
tags("generic", "a area aside b bdo body data div");
for (const tag of ["footer", "header"])
  bind("generic", tag, null, [main, ...nested]);
tags("generic", "hgroup i pre q samp section small span u");
for (const label of ["aria-label", "aria-labelledby"]) {
  bind("complementary", "aside", [present(label)], nested);
  bind("region", "section", [present(label)]);
  bind("form", "form", [present(label)]);
}
bind("form", "form", [present("name")]);
for (const tag of ["a", "area"]) bind("link", tag, [present("href")]);
bind(
  "listitem",
  "li",
  null,
  ["ol", "ul", "menu"].map((t) => "direct descendant of " + t),
);
bind("img", "img", [present("alt")]);
bind("img", "img", [absent("alt")]);
bind("presentation", "img", [{ name: "alt", value: "" }]);

const tableScope = (role) => "ancestor table element has " + role + " role";
bind("cell", "td", null, [tableScope("table")]);
bind("gridcell", "td", null, [tableScope("grid"), tableScope("treegrid")]);
bind("columnheader", "th");
for (const axis of ["row", "col"])
  for (const suffix of ["", "group"]) {
    bind(axis === "col" ? "columnheader" : "rowheader", "th", [
      { name: "scope", value: axis + suffix },
    ]);
  }

for (const value of ["button", "image", "reset", "submit"])
  bind("button", "input", [type(value)]);
bind("button", "button");
for (const [kind, role] of Object.entries({
  checkbox: "checkbox",
  radio: "radio",
  range: "slider",
  number: "spinbutton",
}))
  bind(role, "input", [type(kind)]);
const noList = ["the list attribute is not set"];
bind("textbox", "input", [absent("type"), absent("list")], noList);
for (const value of ["email", "search", "tel", "text", "url"]) {
  bind("combobox", "input", [present("list"), type(value)]);
  bind(
    value === "search" ? "searchbox" : "textbox",
    "input",
    [absent("list"), type(value)],
    noList,
  );
}
bind("textbox", "textarea");
bind(
  "combobox",
  "select",
  [absent("multiple"), absent("size")],
  [
    "the multiple attribute is not set and the size attribute does not have a value greater than 1",
  ],
);
bind(
  "listbox",
  "select",
  [{ name: "size", constraints: [">1"] }],
  ["the size attribute value is greater than 1"],
);
bind("listbox", "select", [{ name: "multiple" }]);
bind("listbox", "datalist");
module.exports = byRole;
