"use strict";
const assert = require("node:assert/strict"),
  { createRequire } = require("node:module");
const { directory } = require("./caller.cjs");
const id = "@asamuzakjp/dom-selector",
  candidate = require(directory("vasamuzakjp-dom-selector"));
const html =
  '<!doctype html><style>button.day:not([disabled]){color:rgb(40, 50, 60)}</style><main lang="en-US"><section class="calendar"><button class="day" id="today"><b>14</b></button><button class="day" disabled>15</button><button class="day">16</button></section><form><input required><input type="checkbox" checked><label>date</label></form><aside dir="rtl"><p dir="auto">١٢ שלום</p><input dir="auto" value="(42) مسائل"><bdi>abc</bdi><span>test</span></aside><a href="#today">Back</a><table><tr><td data-column="math"><math><mi>x</mi></math></td></tr></table></main>';
if (process.argv.includes("--app")) {
  require(id);
  const tally = {};
  require.cache[require.resolve(id)].exports = {
    DOMSelector: class extends candidate.DOMSelector {
      constructor(...args) {
        super(...args);
        for (const key of [
          "check",
          "matches",
          "closest",
          "querySelector",
          "querySelectorAll",
          "clear",
        ]) {
          tally[key] = 0;
          const call = this[key];
          this[key] = (...args) => {
            tally[key]++;
            return call(...args);
          };
        }
      }
    },
  };
  const w = new (require("jsdom").JSDOM)(html).window;
  try {
    const doc = w.document,
      button = doc.querySelector("#today"),
      grid = button.closest("section");
    assert.equal(grid, doc.getElementsByTagName("section")[0]);
    assert.equal(w.getComputedStyle(button).color, "rgb(40, 50, 60)");
    const snapshot = grid.querySelectorAll(":scope > .day:not([disabled])");
    assert.equal(snapshot.length, 2);
    button.disabled = true;
    assert.equal(grid.querySelectorAll(".day:not([disabled])").length, 1);
    assert.equal(snapshot[0], button);
    button.disabled = false;
    const field = doc.querySelector("aside input");
    assert.equal(field.matches(":dir(rtl)"), true);
    field.value = "x";
    assert.equal(field.matches(":dir(ltr)"), true);
    const question = doc.querySelector("aside p");
    question.textContent = "😀ש";
    assert.equal(question.matches(":dir(rtl)"), true);
    const form = doc.querySelector("form");
    let events = 0;
    form.addEventListener("invalid", () => events++, true);
    assert.equal(form.matches(":invalid"), true);
    assert.equal(events, 0);
    form.firstElementChild.value = "ready";
    assert.equal(form.matches(":valid"), true);
    const fragment = doc.createDocumentFragment();
    fragment.append(doc.createElement("div"), doc.createElement("input"));
    assert.equal(fragment.querySelector("input"), fragment.lastChild);
    assert.throws(() => doc.querySelectorAll("p["), { name: "SyntaxError" });
    const list = doc.createElement("ul"),
      item = doc.createElement("li");
    list.tabIndex = item.tabIndex = -1;
    list.append(item);
    doc.body.append(list);
    list.focus();
    item.focus();
    assert.equal(item.matches(":focus-visible"), false);
    button.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    assert.equal(button.matches(":hover"), true);
    item.focus();
    assert.equal(item.matches(":focus-visible"), false);
    item.dispatchEvent(
      new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    assert.equal(item.matches(":focus-visible"), true);
    // A programmatic return after Escape keeps the previous focus cue.
    button.focus();
    assert.equal(button.matches(":focus-visible"), false);
    button.dispatchEvent(
      new w.KeyboardEvent("keydown", { key: "Tab", bubbles: true }),
    );
    assert.equal(button.matches(":focus-visible"), false);
    field.focus();
    assert.equal(field.matches(":focus-visible"), true);
    for (const [method, n] of Object.entries(tally)) assert.ok(n > 0, method);
    console.log(
      "jsdom wrapper identity, live queries, computed styles, validation, direction and focus passed",
    );
  } finally {
    w.close();
  }
} else {
  const controls = [
    require(id),
    createRequire(__dirname + "/selector-current/package.json")(id),
  ];
  const { JSDOM } = require("jsdom");
  const w = new JSDOM(html).window,
    d = w.document;
  const local = new candidate.DOMSelector(w, d);
  const queries = new Set([
    "button",
    ".day",
    '[data-column="math"]',
    "[type=checkbox]:checked",
    "main:lang(en)",
    "main:has(> aside)",
    "button:not([disabled])",
    "button.day:not(:last-child)",
    "b,button,.day",
    '[role="button"],button,input',
    "section > :first-child",
    "section > :last-child",
    "button:nth-child(2)",
    "button:nth-of-type(odd)",
    "button:disabled",
    "button:enabled",
    "input:required",
    "input:invalid",
    "input:valid",
    "a:link",
    "a:visited",
    "aside :dir(rtl)",
    "aside :dir(ltr)",
    "p:dir(rtl)",
    "main :is(button, input)",
    "main :where(b, label)",
    "td mi",
    "section:has(.day)",
    "button + button",
    "button ~ button",
    "form:invalid",
    "main .missing",
    ":root",
    "input:focus",
    ":focus-visible",
    ":hover",
    ":active",
    ":modal",
    ":popover-open",
  ]);
  for (const a of ["main", "section", "form", "aside", ".calendar"])
    for (const b of [".day", "input", "button", "p", "b"])
      for (const combinator of [" ", " > "]) queries.add(a + combinator + b);
  const elements = Array.from(d.getElementsByTagName("*")),
    number = (x) => elements.indexOf(x);
  let pairs = 0;
  try {
    for (const lib of controls) {
      const ref = new lib.DOMSelector(w, d);
      for (const q of queries) {
        assert.deepEqual(
          local.querySelectorAll(q, d).map(number),
          ref.querySelectorAll(q, d).map(number),
          q,
        );
        assert.equal(
          number(local.querySelector(q, d)),
          number(ref.querySelector(q, d)),
          q,
        );
        for (const el of elements) {
          const label = q + " on " + el.localName;
          assert.equal(local.matches(q, el), ref.matches(q, el), label);
          assert.equal(
            number(local.closest(q, el)),
            number(ref.closest(q, el)),
            label,
          );
          const x = local.check(q, el),
            y = ref.check(q, el);
          assert.equal(x.match, !!y.match, label);
          assert.equal(x.pseudoElement, y.pseudoElement ?? null, label);
          pairs++;
        }
      }
      const button = d.getElementById("today");
      for (const q of [
        "button::before",
        "input::placeholder",
        "::-moz-focus-inner",
        "::-webkit-scrollbar-thumb",
        "::selection",
        "dialog::backdrop",
        "button, b::after",
      ]) {
        const x = local.check(q, button),
          y = ref.check(q, button);
        assert.deepEqual(
          [x.match, x.pseudoElement],
          [y.match, y.pseudoElement],
          q,
        );
      }
      for (const q of ["p[", ":unknown"])
        assert.throws(() => local.querySelectorAll(q, d), {
          name: "SyntaxError",
        });
    }
  } finally {
    w.close();
  }
  // Install the packed implementation before the jsdom module graph is loaded
  // in a separate process so the original engine cannot serve the queries.
  const child = require("node:child_process").execFileSync;
  const runtime = typeof Bun === "object" ? "bun" : process.execPath;
  process.stdout.write(
    child(runtime, [__filename, "--app"], { encoding: "utf8" }),
  );
  console.log(
    pairs,
    "selector/element comparisons, styles, closest and ordered queries passed",
  );
}
