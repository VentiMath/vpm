"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const { JSDOM } = require("jsdom");
const { window: w } = new JSDOM(
  '<main><h2>Practice</h2><label for="q">Find a paper</label><input id="q" placeholder="Search" value="A"><section aria-label="Rounds"><button data-testid="next" aria-describedby="hint">Next</button><button title="Sample">Next</button><p id="hint">Move forward</p></section><div hidden><button>Missing</button></div><a href="/archive">2025</a><label><input type="checkbox" checked>Watch</label><select aria-label="Team"><option>A</option><option selected>B</option></select><div role="switch checkbox" aria-checked="true" aria-label="Remind"></div><img alt="Diagram"><span>  spaced   text  </span><span>9 <b>items</b></span><textarea aria-labelledby="hint"></textarea><div role="status">Saving</div></main>',
  { url: "https://example.org/" },
);
const root = w.document.body;
globalThis.document = w.document;
globalThis.window = w;
const api = require(directory("vtesting-library-dom"));
const controls = [
  require("@testing-library/dom"),
  require("node:module").createRequire(__dirname + "/dom-control/package.json")(
    "@testing-library/dom",
  ),
];
let checks = 0;
const samples = [
  ["Role", "button"],
  ["Role", "button", { name: "Next", description: /forward/ }],
  ["Role", "button", { hidden: true }],
  ["Role", "region", { name: "Rounds" }],
  ["Role", "heading", { level: 2, name: "Practice" }],
  ["Role", "link", { name: /2025/ }],
  ["Role", "checkbox", { checked: true }],
  ["Role", "checkbox", { queryFallbacks: true }],
  ["Role", "switch", { name: "Remind", checked: true }],
  ["Role", "option", { selected: true }],
  ["Role", "combobox", { name: "Team" }],
  ["Role", "img", { name: /Diag/ }],
  ["Role", "status"],
  ["Role", "textbox", { name: /paper/ }],
  ["Role", "textbox", { name: "Move forward" }],
  ["LabelText", "Watch"],
  ["LabelText", /paper/],
  ["LabelText", "Move forward"],
  ["LabelText", "Team"],
  ["DisplayValue", "B"],
  ["DisplayValue", "A"],
  ["PlaceholderText", /sea/i],
  ["Text", "spaced text"],
  ["Text", "items"],
  ["Text", "9"],
  ["Text", "next", { exact: false }],
  ["Text", "Next", { selector: "button" }],
  ["Text", (s, el) => s === "Next" && el.title === "Sample"],
  ["Text", "Absent"],
  ["TestId", "next"],
  ["Title", "Sample"],
  ["AltText", "Diagram"],
];
function outcome(call) {
  try {
    const value = call();
    return Array.isArray(value) ? value : value === null ? null : [value];
  } catch (err) {
    if (err.name !== "TestingLibraryElementError") throw err;
    return "error";
  }
}
for (const ref of controls) {
  for (const [kind, query, opts] of samples)
    for (const method of ["getBy", "getAllBy", "queryBy", "queryAllBy"]) {
      const key = method + kind;
      const expected = outcome(() => ref.within(root)[key](query, opts));
      const got = outcome(() => api.within(root)[key](query, opts));
      const title = key + " " + String(query) + " " + JSON.stringify(opts);
      if (Array.isArray(expected)) {
        assert.ok(Array.isArray(got), title);
        assert.equal(got.length, expected.length, title);
        expected.forEach((el, i) => assert.ok(el === got[i], title));
      } else assert.equal(got, expected, title);
      checks++;
    }
  const input = root.querySelector("input");
  for (const method of [
    "click",
    "change",
    "keyDown",
    "keyUp",
    "pointerDown",
    "pointerMove",
    "pointerUp",
    "pointerEnter",
    "pointerLeave",
    "touchEnd",
    "blur",
    "focus",
    "input",
    "submit",
    "paste",
    "compositionStart",
    "compositionEnd",
  ]) {
    const event = (lib) => {
      const e = lib.createEvent[method](input, {
        key: "Enter",
        button: 0,
        clientX: 10,
      });
      return [
        e.constructor.name,
        e.type,
        e.bubbles,
        e.cancelable,
        e.composed,
        e.key,
        e.clientX,
      ];
    };
    assert.deepEqual(event(api), event(ref), method);
    checks++;
  }
}
async function exercise(lib) {
  const box = w.document.createElement("form");
  root.appendChild(box);
  box.innerHTML =
    '<input aria-label="Score"><button type="button">Send</button>';
  let wrappers = 0,
    asyncCalls = 0,
    events = 0,
    setter = 0;
  const previous = lib.getConfig();
  const q = lib.within(box);
  try {
    lib.configure({
      eventWrapper: (fn) => {
        wrappers++;
        return fn();
      },
      asyncWrapper: (fn) => {
        asyncCalls++;
        return fn();
      },
    });
    const input = q.getByLabelText("Score");
    const native = Object.getOwnPropertyDescriptor(
      w.HTMLInputElement.prototype,
      "value",
    );
    Object.defineProperty(input, "value", {
      get: native.get,
      set(value) {
        setter++;
        native.set.call(this, value);
      },
    });
    input.addEventListener("change", () => events++);
    lib.fireEvent.change(input, { target: { value: "42" } });
    const button = q.getByRole("button");
    button.addEventListener("click", (e) => {
      e.preventDefault();
      w.queueMicrotask(() => {
        button.setAttribute("aria-label", "Saved");
      });
    });
    const dispatched = lib.fireEvent.click(button);
    const found = await q.findByRole("button", { name: "Saved" });
    const waiting = lib.waitForElementToBeRemoved(() =>
      q.queryByRole("button"),
    );
    w.queueMicrotask(() => button.remove());
    await waiting;
    const before = q.getByRole("textbox");
    input.setAttribute("type", "checkbox");
    return [
      input.value,
      events,
      setter,
      dispatched,
      found === button,
      wrappers,
      asyncCalls,
      before === input,
      q.queryByRole("textbox") === null,
      q.getByRole("checkbox") === input,
    ];
  } finally {
    lib.configure(previous);
    box.remove();
  }
}
async function run() {
  const observations = await exercise(api);
  for (const ref of controls)
    assert.deepEqual(observations, await exercise(ref));
  assert.equal(api.screen.getByTestId("next"), root.querySelector("button"));
  const foreign = new JSDOM("<button>Open</button>");
  try {
    const target = api.within(foreign.window.document.body).getByRole("button");
    assert.ok(
      api.createEvent.click(target) instanceof foreign.window.MouseEvent,
    );
  } finally {
    foreign.window.close();
  }
  const { buildSync } = require("esbuild");
  const result = buildSync({
    entryPoints: [directory("vtesting-library-dom") + "/index.mjs"],
    write: false,
    platform: "browser",
    bundle: true,
    metafile: true,
  });
  assert.ok(
    Object.keys(result.metafile.inputs).every(
      (input) =>
        !input.includes("node_modules/") ||
        /node_modules\/v(?:testing-library-dom|dom-accessibility-api|aria-query)\//.test(
          input,
        ),
    ),
  );
  console.log(
    checks,
    "query and event comparisons, adapter hooks, live roots, iframe and browser bundle passed",
  );
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => w.close());
