"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM, VirtualConsole } = require("vjsdom");
function open(t, html = "", options = {}) {
  const dom = new JSDOM("<!doctype html>" + html, {
    url: "https://example.org/problems/42",
    pretendToBeVisual: true,
    ...options,
  });
  t.after(() => dom.window.close());
  return dom.window;
}
test("CommonJS and ESM share the constructor, separate windows isolate patchable elements", async (t) => {
  assert.equal((await import("vjsdom")).JSDOM, JSDOM);
  const a = open(t),
    b = open(t);
  a.HTMLCanvasElement.prototype.getContext = () => 123;
  assert.equal(a.document.createElement("canvas").getContext(), 123);
  assert.equal(b.document.createElement("canvas").getContext(), null);
  assert.notEqual(a.Node, b.Node);
  const el = a.document.createElement("button");
  assert.ok(el instanceof a.HTMLElement);
  assert.ok(!(el instanceof b.HTMLElement));
  a.localStorage.setItem("draft/a", "text");
  assert.equal(a.localStorage["draft/a"], "text");
  assert.deepEqual(Object.keys(a.localStorage), ["draft/a"]);
  assert.equal(b.localStorage.getItem("draft/a"), null);
  assert.equal(a.document.hidden, false);
});
test("document write, template fragments, entity decoding and SVG", (t) => {
  const w = open(t);
  const d = w.document;
  d.write(
    '<!doctype html><html><head><title>Print</title></head><body><main id="sheet"></main></body></html>',
  );
  d.close();
  const el = d.querySelector("#sheet");
  el.append(
    JSDOM.fragment('<p>a &amp; b</p><svg viewBox="0 0 2 2"><path/></svg>'),
  );
  assert.equal(d.title, "Print");
  assert.equal(el.textContent, "a & b");
  assert.equal(
    el.querySelector("path").namespaceURI,
    "http://www.w3.org/2000/svg",
  );
  assert.equal(el.lastChild.ownerDocument, d);
  assert.equal(el.firstChild.outerHTML, "<p>a &amp; b</p>");
  assert.equal(d.readyState, "complete");
});
test("events use original route and listener snapshots even when removed in capture", (t) => {
  const w = open(t, "<section><button>select</button></section>"),
    d = w.document,
    b = d.querySelector("button"),
    p = b.parentNode;
  const seen = [];
  const abort = new w.AbortController();
  const fn = () => seen.push("stale");
  p.addEventListener(
    "click",
    () => {
      seen.push("capture");
      b.remove();
      abort.abort();
    },
    { capture: true, once: true },
  );
  b.addEventListener("click", fn, { signal: abort.signal });
  b.addEventListener(
    "click",
    (e) => {
      seen.push(e.eventPhase);
      e.preventDefault();
    },
    { passive: true },
  );
  p.addEventListener("click", (e) => seen.push(e.composedPath().includes(w)));
  assert.equal(
    b.dispatchEvent(
      new w.MouseEvent("click", { bubbles: true, cancelable: true }),
    ),
    true,
  );
  assert.deepEqual(seen, ["capture", 2, true]);
  b.click();
  assert.deepEqual(seen, ["capture", 2, true, 2]);
});
test("checkable activation bypasses a React-style value tracker and restores cancellation", (t) => {
  const w = open(t, "<label><input type=checkbox><span>Choice</span></label>"),
    d = w.document,
    box = d.querySelector("input");
  assert.ok("oninput" in d);
  const native = Object.getOwnPropertyDescriptor(
    w.HTMLInputElement.prototype,
    "checked",
  );
  let writes = 0;
  Object.defineProperty(box, "checked", {
    get: native.get,
    set(v) {
      writes++;
      native.set.call(this, v);
    },
  });
  const seen = [];
  for (const name of ["click", "input", "change"])
    box.addEventListener(name, () => seen.push(name + ":" + box.checked));
  d.querySelector("span").click();
  assert.equal(box.checked, true);
  box.addEventListener("click", (e) => e.preventDefault(), { once: true });
  box.click();
  assert.equal(box.checked, true);
  assert.equal(writes, 0);
  assert.deepEqual(seen, [
    "click:true",
    "input:true",
    "change:true",
    "click:false",
  ]);
});
test("retarget composed events but retain the input in the path", (t) => {
  const w = open(t, "<section></section>"),
    d = w.document,
    host = d.querySelector("section"),
    shadow = host.attachShadow({ mode: "open" }),
    input = d.createElement("input");
  shadow.append(input);
  const seen = [];
  host.addEventListener("keydown", (e) =>
    seen.push([e.target === host, e.composedPath()[0] === input]),
  );
  for (const composed of [false, true])
    input.dispatchEvent(
      new w.KeyboardEvent("keydown", {
        bubbles: true,
        composed,
        key: "PageUp",
      }),
    );
  assert.deepEqual(seen, [[true, true]]);
  assert.equal(input.isConnected, true);
});
test("observers run in a microtask and report replacement as one change", async (t) => {
  const w = open(t, "<div><i></i></div>"),
    el = w.document.querySelector("div");
  const batches = [];
  const ob = new w.MutationObserver((records) => batches.push(records));
  ob.observe(el, {
    childList: true,
    subtree: true,
    attributeFilter: ["title"],
    attributeOldValue: true,
  });
  el.innerHTML = '<b title="one">a</b><em>b</em>';
  el.firstChild.id = "ignored";
  el.firstChild.title = "two";
  assert.equal(batches.length, 0);
  await Promise.resolve();
  assert.equal(batches.length, 1);
  assert.deepEqual(
    batches[0].map((r) => [
      r.type,
      r.oldValue,
      r.addedNodes.length,
      r.removedNodes.length,
    ]),
    [
      ["childList", null, 2, 1],
      ["attributes", "one", 0, 0],
    ],
  );
  el.firstChild.title = "third";
  ob.disconnect();
  await Promise.resolve();
  assert.equal(batches.length, 1);
});
test("details coalesces toggle events and close cancels pending callbacks", async (t) => {
  const w = open(
      t,
      "<details><summary>Show</summary><p>Solution</p></details>",
    ),
    d = w.document;
  const events = [];
  d.querySelector("details").addEventListener("toggle", (e) =>
    events.push(e.target.open),
  );
  d.querySelector("summary").click();
  assert.deepEqual(events, []);
  await new Promise((r) => setTimeout(r, 12));
  assert.deepEqual(events, [true]);
  w.setTimeout(() => events.push(false), 1);
  w.close();
  await new Promise((r) => setTimeout(r, 12));
  assert.deepEqual(events, [true]);
});
test("no automatic scripts or network resources and only explicit evaluation of trusted input", (t) => {
  const source = '<script>window.started=true</script><img src="external.png">';
  const d = open(t, source);
  assert.equal(d.started, undefined);
  assert.equal(d.eval, undefined);
  const messages = [];
  const vc = new VirtualConsole();
  vc.on("log", (value) => messages.push(value));
  const w = open(t, source, { runScripts: "outside-only", virtualConsole: vc });
  assert.equal(w.started, undefined);
  w.eval(
    "document.body.dataset.value='ok'; console.error('log only');console.log(location.hostname)",
  );
  assert.equal(w.document.body.dataset.value, "ok");
  assert.deepEqual(messages, ["example.org"]);
  assert.throws(() => new JSDOM("", { runScripts: "dangerously" }));
  assert.throws(() => new JSDOM("", { resources: "usable" }));
});
test("tree insertion rejects cycles and keeps live collections distinct from snapshots", (t) => {
  const d = open(t, "<ul><li>1</li></ul>").document;
  const ul = d.querySelector("ul"),
    items = ul.children,
    snapshot = ul.querySelectorAll("li");
  assert.equal(items.length, 1);
  ul.append(ul.firstChild.cloneNode(true));
  assert.equal(items.length, 2);
  assert.equal(snapshot.length, 1);
  assert.throws(
    () => ul.firstChild.appendChild(ul),
    (e) => e.name === "HierarchyRequestError",
  );
  assert.equal(items.length, 2);
});

test("CSS.escape works before parsing, per window and without patching the host", (t) => {
  const host = globalThis.CSS;
  const w = open(t, "", {
    beforeParse(win) {
      assert.equal(win.CSS.escape("1:a"), "\\31 \\:a");
    },
  });
  const other = open(t);
  const el = w.document.createElement("h2");
  w.document.body.append(el);
  for (const id of ["_r_4_", ":r3:", "7:title", "a b", "id.foo", "-3:a"]) {
    el.id = id;
    assert.equal(w.document.querySelector("#" + w.CSS.escape(id)), el, id);
  }
  assert.throws(() => w.CSS.escape(), TypeError);
  assert.notEqual(w.CSS, other.CSS);
  w.CSS.escape = () => "overridden";
  assert.equal(other.CSS.escape("a:b"), "a\\:b");
  assert.equal(globalThis.CSS, host);
});

test("scroll geometry sees computed writing modes without changing inline declarations", (t) => {
  const w = open(
    t,
    "<style>.vertical { writing-mode: vertical-rl; direction: rtl } .row {writing-mode:sideways-lr!important}</style><div><section><span></span></section></div>",
  );
  const el = w.document.querySelector("span");
  const panel = w.document.querySelector("div");
  const axes = () => {
    const s = w.getComputedStyle(el);
    assert.equal(s.getPropertyValue("writing-mode"), s.writingMode);
    return [s.writingMode, s.direction];
  };
  assert.deepEqual(axes(), ["horizontal-tb", "ltr"]);
  assert.equal(el.style.writingMode, "");
  panel.className = "vertical";
  assert.deepEqual(axes(), ["vertical-rl", "rtl"]);
  el.className = "row";
  el.style.writingMode = "vertical-lr";
  assert.deepEqual(axes(), ["sideways-lr", "rtl"]);
  el.className = "";
  assert.deepEqual(axes(), ["vertical-lr", "rtl"]);
  el.style.writingMode = "inherit";
  assert.deepEqual(axes(), ["vertical-rl", "rtl"]);
  el.style.writingMode = "initial";
  assert.deepEqual(axes(), ["horizontal-tb", "rtl"]);
  el.style.writingMode = "unset";
  panel.style.writingMode = "tb-rl";
  assert.deepEqual(axes(), ["vertical-rl", "rtl"]);
  panel.style.writingMode = "sideways-rl";
  assert.deepEqual(axes(), ["sideways-rl", "rtl"]);
  panel.className = "";
  panel.setAttribute("dir", "rtl");
  assert.deepEqual(axes(), ["sideways-rl", "rtl"]);
  panel.setAttribute("dir", "ltr");
  assert.deepEqual(axes(), ["sideways-rl", "ltr"]);
});
