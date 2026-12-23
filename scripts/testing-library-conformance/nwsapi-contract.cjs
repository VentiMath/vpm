"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const id = "@asamuzakjp/nwsapi",
  original = require(id),
  candidate = require(directory("vasamuzakjp-nwsapi"));
const tally = { match: 0, closest: 0, select: 0 };
require.cache[require.resolve(id)].exports = (env) => {
  const engine = candidate(env);
  const wrapper = { ...engine };
  for (const method of Object.keys(tally))
    wrapper[method] = (...args) => {
      tally[method]++;
      return engine[method](...args);
    };
  return wrapper;
};
const { window: w } = new (require("jsdom").JSDOM)(
  '<!doctype html><style>button.day:not([disabled]){color:#1976d2}</style><main class="page"><section class="calendar"><button class="day current" id="today"><b>14</b></button><button disabled class="day">15</button><button class="day">16</button></section><aside id="sidebar"><a href="#today" data-title="today">today</a><input type="checkbox" checked><span role="switch checkbox"></span><p><sup>3</sup></p></aside><table><thead><tr><th scope="col">Header</th></tr></thead><tbody><tr><td><math><annotation>n</annotation></math></td></tr></tbody></table></main>',
);
try {
  const d = w.document,
    env = { document: d, DOMException: w.DOMException },
    orig = original(env),
    local = candidate(env);
  for (const nw of [orig, local]) nw.configure({ LOGERRORS: false });
  const all = Array.from(d.getElementsByTagName("*")),
    pos = (n) => all.indexOf(n);
  const main = d.getElementsByTagName("main")[0],
    today = d.getElementById("today");
  const selectors = new Set([
    "*",
    "button",
    "p",
    "a:link",
    '[role~="switch"]',
    '[data-title^="tod"]',
    '[data-title$="day"]',
    '[data-title*="oda"]',
    '[role~="button"],button,input',
    "button:not([disabled])",
    "input:checked",
    "th[scope=col]",
    'thead th[scope="col"]',
    "tbody tr",
    "tbody td annotation",
    "[id]",
    "main > aside input",
    "section button:first-of-type",
    "button:nth-of-type(2)",
    "button:nth-child(odd)",
    "button:last-child",
    "main :is(p,sup)",
    "b,button.day,.day",
    "button+button",
    "button ~ .day",
    "section+aside",
    "main > [class~=calendar]",
    '[role="menu"],[role="listbox"]',
    "aside > p > sup",
  ]);
  for (const left of [
    "main",
    "main.page",
    ".calendar",
    "#sidebar",
    "table",
    "tr",
  ])
    for (const combinator of [" ", " > ", " ~ ", " + "])
      for (const right of ["*", "input", ".day", "[id]", "aside", "td"])
        selectors.add(left + combinator + right);
  for (const selector of selectors) {
    for (const root of [d, main]) {
      assert.deepEqual(
        local.select(selector, root).map(pos),
        orig.select(selector, root).map(pos),
        selector,
      );
      assert.equal(
        pos(local.first(selector, root)),
        pos(orig.first(selector, root)),
        selector,
      );
    }
    for (const el of all) {
      assert.equal(
        local.match(selector, el),
        orig.match(selector, el),
        selector,
      );
      assert.equal(
        pos(local.closest(selector, el)),
        pos(orig.closest(selector, el)),
        selector,
      );
    }
  }
  assert.equal(w.getComputedStyle(today).color, "rgb(25, 118, 210)");
  assert.equal(d.querySelectorAll(".calendar button").length, 3);
  assert.equal(today.firstElementChild.closest("button"), today);
  assert.ok(today.matches(".current"));
  for (const key in tally) assert.ok(tally[key] > 0, key);
  // A callback can change membership. Visit the original snapshot and
  // leave the next call to observe the new classes.
  const liveProbe = main.cloneNode(true);
  const before = local.select("button.day", liveProbe);
  const changed = local.select(".day", liveProbe, (el) =>
    el.classList.remove("day"),
  );
  assert.equal(before.length, 3);
  assert.equal(changed.length, 3);
  for (let i = 0; i < 3; i++) assert.equal(changed[i], before[i]);
  assert.equal(local.select(".day", liveProbe).length, 0);
  const kept = local.select(".current");
  today.className = "previous";
  assert.equal(kept[0], today);
  assert.equal(local.first(".current"), null);
  const detached = d.createDocumentFragment();
  const clone = main.cloneNode(true);
  detached.appendChild(clone);
  assert.equal(local.select("aside [role~=switch]", detached).length, 1);
  assert.equal(local.select("td annotation", clone).length, 1);
  assert.equal(local.select("section:has(> button[disabled])", main).length, 1);
  console.log(
    selectors.size,
    "selectors tested with two roots,",
    all.length,
    "elements, four operations, live styles and detached queries",
  );
} finally {
  w.close();
}
