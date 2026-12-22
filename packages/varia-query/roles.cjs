"use strict";
// Group roles by shared capabilities. The query layer reads membership and
// default strings from props and never needs to traverse an inheritance tree.
const words = (s) => s.split(" ");
const categories = words(
  "command composite input landmark range roletype section sectionhead select structure widget window",
);
const documents = words(
  "abstract acknowledgments afterword appendix backlink biblioentry bibliography biblioref chapter colophon conclusion cover credit credits dedication endnote endnotes epigraph epilogue errata example footnote foreword glossary glossref index introduction noteref notice pagebreak pagefooter pageheader pagelist part preface prologue pullquote qna subtitle tip toc",
).map((part) => "doc-" + part);
const graphics = words("graphics-document graphics-object graphics-symbol");
const concrete = [
  "button checkbox combobox link menuitem menuitemcheckbox menuitemradio option radio searchbox slider spinbutton switch tab textbox treeitem",
  "grid listbox menu menubar radiogroup tablist tree treegrid",
  "banner complementary contentinfo form main navigation region search",
  "alert alertdialog dialog log marquee status timer tooltip",
  "application article blockquote caption cell code columnheader definition deletion directory document emphasis feed figure generic gridcell group heading img insertion list listitem mark math meter none note paragraph presentation progressbar row rowgroup rowheader scrollbar separator strong subscript superscript table tabpanel term time toolbar",
]
  .flatMap(words)
  .sort();

const byName = new Map();
for (const name of [...categories, ...concrete, ...documents, ...graphics]) {
  byName.set(name, { abstract: categories.includes(name), props: {} });
}

function assign(roles, attributes) {
  const props = words(attributes).map((pair) => {
    const [key, value = null] = pair.split("=");
    return ["aria-" + key, value];
  });
  for (const role of typeof roles === "string" ? words(roles) : roles) {
    const data = byName.get(role).props;
    for (const [key, value] of props) data[key] = value;
  }
}
const globalRoles = [...byName.keys()].filter(
  (k) => k !== "none" && k !== "doc-pullquote",
);
assign(
  globalRoles,
  "atomic busy controls current describedby details dropeffect flowto grabbed hidden keyshortcuts label labelledby live owns relevant roledescription",
);
assign("alert status", "atomic=true");
assign("alert", "live=assertive");
assign("status log", "live=polite");
assign("window alertdialog dialog", "modal");
assign(
  "mark doc-pageheader doc-pagefooter",
  "braillelabel brailleroledescription description",
);

const specialized = [...documents, ...graphics].filter(
  (k) => k !== "doc-pullquote",
);
assign(specialized, "disabled invalid errormessage haspopup");
assign(
  specialized.filter((k) => k !== "doc-pageheader" && k !== "doc-pagefooter"),
  "expanded",
);
assign(
  "composite input select application button checkbox columnheader combobox grid gridcell group link listbox menu menubar menuitem menuitemcheckbox menuitemradio option radio radiogroup row rowheader scrollbar searchbox separator slider spinbutton switch tab tablist textbox toolbar tree treegrid treeitem",
  "disabled",
);
assign(
  "composite select application combobox grid group listbox menu menubar radiogroup row searchbox spinbutton tablist textbox toolbar tree treegrid graphics-object",
  "activedescendant",
);
assign(
  "application checkbox columnheader combobox gridcell listbox menuitemcheckbox menuitemradio radiogroup rowheader searchbox slider spinbutton switch textbox tree treegrid",
  "errormessage invalid",
);
assign(
  "checkbox columnheader combobox gridcell listbox menuitemcheckbox menuitemradio radiogroup rowheader searchbox spinbutton switch textbox tree treegrid",
  "required",
);
assign(
  "checkbox columnheader combobox grid gridcell listbox menuitemcheckbox menuitemradio radiogroup rowheader searchbox slider spinbutton switch textbox treegrid",
  "readonly",
);
assign(
  "application button columnheader gridcell link menuitem menuitemcheckbox menuitemradio rowheader searchbox slider tab textbox treeitem",
  "haspopup",
);
assign(
  "application button checkbox columnheader gridcell link listbox menuitem menuitemcheckbox menuitemradio row rowheader switch tab treeitem",
  "expanded",
);
assign("combobox", "expanded=false haspopup=listbox");
assign("combobox searchbox textbox", "autocomplete");
assign("textbox searchbox", "multiline placeholder");
assign("button", "pressed");
assign(
  "checkbox radio menuitemcheckbox menuitemradio option switch treeitem",
  "checked",
);

assign("grid listbox tablist tree treegrid", "multiselectable");
assign("columnheader gridcell row rowheader", "selected");
assign("option tab treeitem", "selected=false");
assign("columnheader rowheader", "sort");
assign(
  "cell columnheader gridcell rowheader",
  "colspan rowspan colindex rowindex",
);
assign("row", "colindex rowindex");
assign("grid table treegrid", "colcount rowcount");
assign(
  "article listitem menuitem menuitemcheckbox menuitemradio option radio row tab treeitem doc-biblioentry doc-endnote",
  "posinset setsize",
);
assign("heading", "level=2");
assign("listitem row tablist treeitem doc-biblioentry doc-endnote", "level");

assign("select radiogroup treegrid", "orientation");
assign("listbox menu scrollbar tree", "orientation=vertical");
assign(
  "menubar separator slider tablist toolbar doc-pagebreak",
  "orientation=horizontal",
);
assign("range progressbar", "valuemin valuemax valuenow");
assign(
  "meter scrollbar separator slider doc-pagebreak",
  "valuemin=0 valuemax=100 valuenow valuetext",
);
assign("spinbutton", "valuemin valuemax valuenow=0 valuetext");
assign("progressbar", "valuetext");
for (const role of byName.values()) {
  Object.freeze(role.props);
  Object.freeze(role);
}
module.exports = byName;
