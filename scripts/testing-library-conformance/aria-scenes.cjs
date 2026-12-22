"use strict";
const { getByRole, queryAllByRole, getRoles } = require("@testing-library/dom");
const {
  toHaveRole,
  toBeChecked,
} = require("@testing-library/jest-dom/matchers");

module.exports = function observe(document) {
  const root = document.body;
  root.innerHTML = `
 <header><a href="/profile">My account</a></header>
 <main><h2>Competition</h2><form aria-label="Signup">
 <label>Grade<input type="number" value="6"></label>
 <label>Team<input type="text"></label><datalist id="teams"><option>North</option></datalist>
 <label>Language<select><option>French</option><option>English</option></select></label>
 <label><input type="checkbox" checked>Participating</label>
 <button type="button" aria-pressed="true">Pen</button>
 <button type="button" aria-expanded="false">Instructions</button>
 <button role="switch" aria-checked="true">Timer</button>
 <button role="tab" aria-selected="true">Details</button>
 <button role="tab" aria-selected="false">Scores</button>
 <output aria-busy="false">Ready</output></form>
 <a aria-current="page" href="#one">First</a>
 <div role="slider" aria-valuenow="6" aria-valuemin="2" aria-valuemax="9" aria-valuetext="Six"></div>
 <section aria-label="Result"><img alt=""><img alt="Figure"></section>
 <table><tbody><tr><th scope="row">A</th><td>10</td></tr></tbody></table></main>`;
  const q = (role, filter) => getByRole(root, role, filter);
  const checked = q("checkbox", { checked: true }),
    toggle = q("switch", { checked: true });
  const matches = [checked, toggle].map(
    (element) => toBeChecked.call({}, element).pass,
  );
  const team = q("textbox", { name: "Team" }),
    language = q("combobox", { name: "Language" });
  const kind = (el, role) => toHaveRole.call({}, el, role).pass;
  const start = [
    kind(team, "textbox"),
    kind(checked, "checkbox"),
    kind(language, "combobox"),
    kind(toggle, "switch"),
  ];
  const hits = [
    q("form"),
    q("heading", { level: 2 }),
    q("button", { pressed: true }),
    q("button", { expanded: false }),
    q("link", { current: "page" }),
    q("tab", { selected: true }),
    q("status", { busy: false }),
    q("slider", { value: { now: 6, min: 2, max: 9, text: "Six" } }),
    q("cell"),
    q("rowheader"),
    q("region"),
    q("img"),
    q("presentation"),
    q("spinbutton"),
  ];
  const names = hits.map((el) => el.localName);
  const summary = Object.entries(getRoles(root)).map(([k, v]) => [k, v.length]);
  const invalid = [];
  for (const [role, filter] of [
    ["heading", { checked: true }],
    ["button", { selected: true }],
    ["link", { value: { min: 2 } }],
  ]) {
    try {
      queryAllByRole(root, role, filter);
      invalid.push(null);
    } catch (e) {
      invalid.push(e.message);
    }
  }
  team.setAttribute("list", "teams");
  language.multiple = true;
  const end = [
    q("combobox", { name: "Team" }) === team,
    q("listbox", { name: "Language" }) === language,
    kind(language, "listbox"),
  ];
  return { matches, start, names, summary, invalid, end };
};
