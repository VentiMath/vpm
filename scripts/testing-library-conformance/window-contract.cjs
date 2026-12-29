"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const { createRequire } = require("node:module");
const { pathToFileURL } = require("node:url");
const candidate = require(directory("vjsdom"));
const control = require(process.env.VPM_JSDOM_REFERENCE || "jsdom");
const source =
  '<!doctype html><html><head><title>Practice</title></head><body><main><h1>Problems</h1><form><label>Answer <input id="x" name="response"></label><button>Save</button></form><ol data-paper="A"></ol></main></body></html>';
const config = {
  url: "https://example.org/contests/round",
  pretendToBeVisual: true,
};
function snapshot(api) {
  const out = {},
    dom = new api.JSDOM(source, config),
    w = dom.window,
    d = w.document;
  try {
    // The handwriting caller catches failed capture on synthetic pen events.
    // 27.4 lacks the method and 31.3 throws NotFoundError without a device.
    const canvas = d.body.appendChild(d.createElement("canvas"));
    canvas.addEventListener("pointerdown", (e) => {
      try {
        canvas.setPointerCapture(e.pointerId);
        out.capture = true;
      } catch {
        out.capture = false;
      }
    });
    canvas.dispatchEvent(
      new w.PointerEvent("pointerdown", { pointerType: "pen", pointerId: 25 }),
    );
    canvas.remove();
    assert.equal(out.capture, false);
    out.page = [
      dom.serialize(),
      d.URL,
      d.baseURI,
      d.compatMode,
      d.hidden,
      d.visibilityState,
      d.defaultView === w,
    ];
    const list = d.querySelector("ol");
    out.dataset = [list.dataset.paper, Object.keys(list.dataset)];
    list.classList.add("solutions", "stack", "solutions");
    list.classList.replace("stack", "compact");
    list.dataset.paperId = "15";
    const live = list.children,
      old = list.querySelectorAll("li");
    const fragment = d.createDocumentFragment();
    for (let i = 0; i < 30; i++) {
      const el = d.createElement("li");
      el.id = "q" + i;
      el.dataset.topic = i % 2 ? "geometry" : "algebra";
      el.textContent = "Q " + (i + 1);
      fragment.append(el);
    }
    list.append(fragment);
    out.collections = [
      live.length,
      old.length,
      list.firstElementChild.id,
      list.lastElementChild.id,
      fragment.childNodes.length,
    ];
    out.traversal = [];
    const it = d.createTreeWalker(list, w.NodeFilter.SHOW_TEXT);
    while (it.nextNode()) out.traversal.push(it.currentNode.data);
    const selectors = [
      "li",
      "[data-topic=geometry]",
      "[id^=q1]",
      "main > ol > li",
      "ol.solutions.compact",
      "li:nth-child(3n+1)",
      "li:not([data-topic=algebra])",
      "li+li",
      "li ~ li",
      "li:is(:first-child,:last-child)",
      "form label input",
      '[name="response"]',
      "label,button",
      "[data-paper-id]",
    ];
    for (const selector of selectors)
      out[selector] = Array.from(
        d.querySelectorAll(selector),
        (n) => n.id || n.tagName,
      );
    const first = list.firstChild;
    out.moves = [];
    for (let i = 0; i < 35; i++) {
      if (i % 2) list.insertBefore(list.lastChild, list.firstChild);
      else
        list.children[i % list.children.length].after(
          list.children[(i + 7) % list.children.length],
        );
      out.moves.push([
        first.nextSibling?.id,
        first.previousSibling?.id,
        first.closest("main").tagName,
        list.contains(first),
        [...live].map((el) => el.id),
      ]);
    }
    const item = list.firstChild;
    item.innerHTML =
      '<a href="../help?x=1&amp;y=2"><em>Read</em></a><img src="images/a.jpg">';
    out.import = [
      item.outerHTML,
      item.textContent,
      item.querySelector("a").href,
      item.querySelector("img").src,
      item.cloneNode(true).outerHTML,
    ];
    const input = d.getElementById("x"),
      button = d.querySelector("button");
    const events = (out.focus = []);
    for (const name of ["focus", "focusin", "blur", "focusout"])
      d.addEventListener(
        name,
        (e) =>
          events.push([
            name,
            e.eventPhase,
            e.target.localName,
            e.relatedTarget?.localName ?? null,
          ]),
        true,
      );
    input.focus();
    input.value = "3/5";
    input.setSelectionRange(1, 3);
    button.focus();
    out.field = [
      input.value,
      input.selectionStart,
      input.selectionEnd,
      d.activeElement === button,
      input.form === d.querySelector("form"),
      input.labels.length,
    ];
    out.click = [];
    for (const target of [w, d, button.parentElement, button])
      for (const capture of [false, true])
        target.addEventListener(
          "click",
          (e) => {
            out.click.push([
              capture,
              e.eventPhase,
              e.currentTarget.nodeName || "window",
              e.target.localName,
              e.composedPath().length,
            ]);
            if (e.eventPhase === 2) e.preventDefault();
          },
          { capture },
        );
    out.accepted = button.dispatchEvent(
      new w.MouseEvent("click", { cancelable: true, bubbles: true }),
    );
    const detached = d.createElement("div");
    detached.innerHTML =
      '<svg viewBox="0 0 1 2"><path d="M0 1"/></svg><math><mi>x</mi></math>';
    out.svg = [
      detached.innerHTML,
      detached.querySelector("path").namespaceURI,
      detached.querySelector("mi").namespaceURI,
    ];
    const style = d.createElement("style");
    style.textContent = ".supplement { display: none }";
    d.head.append(style);
    button.className = "supplement";
    out.style = [
      w.getComputedStyle(button).display,
      d.styleSheets.length,
      style.sheet.cssRules[0].selectorText,
    ];
    button.style.display = "inline-flex";
    button.style.setProperty("--accent", "#404");
    out.style.push(
      w.getComputedStyle(button).display,
      button.style.getPropertyValue("--accent"),
    );
    const popup = new api.JSDOM();
    try {
      const p = popup.window.document;
      p.open();
      p.write('<!DOCTYPE html><title>Paper</title><main id="sheet"></main>');
      p.close();
      const sheet = p.getElementById("sheet");
      sheet.append(p.importNode(item, true));
      out.print = [
        p.title,
        sheet.innerHTML,
        sheet.firstChild.ownerDocument === p,
        p.defaultView !== w,
      ];
    } finally {
      popup.window.close();
    }
    w.localStorage.setItem("q", "3");
    w.localStorage.setItem("other", "4");
    w.localStorage.removeItem("other");
    w.history.pushState({ paper: 1 }, "", "/papers/a#solutions");
    out.navigation = [
      Object.keys(w.localStorage),
      w.localStorage.q,
      w.location.href,
      w.history.state.paper,
    ];
    return out;
  } finally {
    w.close();
  }
}
async function observe(api) {
  const w = new api.JSDOM(source, config).window,
    events = [];
  try {
    const el = w.document.querySelector("form");
    const observer = new w.MutationObserver((records) =>
      events.push(
        records.map((r) => [
          r.type,
          r.attributeName,
          r.oldValue,
          r.addedNodes.length,
          r.removedNodes.length,
        ]),
      ),
    );
    observer.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeOldValue: true,
    });
    el.setAttribute("id", "one");
    el.id = "two";
    el.querySelector("button").firstChild.data = "Submit";
    el.innerHTML = "<input><button>Next</button>";
    await Promise.resolve();
    observer.disconnect();
    return events;
  } finally {
    w.close();
  }
}
// React inspects event support at import time. Install the candidate first.
async function render() {
  const from = createRequire(__dirname + "/react-control/package.json");
  const { window: w } = new candidate.JSDOM("", config);
  const errors = [];
  w.addEventListener("error", (e) => errors.push(e.error));
  for (const key of [
    "document",
    "window",
    "HTMLElement",
    "HTMLInputElement",
    "Element",
    "DocumentFragment",
    "MutationObserver",
    "navigator",
    "Node",
    "getComputedStyle",
    "requestAnimationFrame",
    "cancelAnimationFrame",
  ])
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value: w[key],
    });
  const R = from("react"),
    h = R.createElement,
    T = from("@testing-library/react");
  function Form() {
    const [answer, setAnswer] = R.useState(""),
      [yes, toggle] = R.useState(false);
    return h(
      "form",
      null,
      h("input", {
        "aria-label": "Answer",
        value: answer,
        onChange: (e) => setAnswer(e.target.value),
      }),
      h(
        "label",
        null,
        h("input", {
          type: "checkbox",
          checked: yes,
          onChange: (e) => toggle(e.target.checked),
        }),
        h("span", null, "Credit"),
      ),
      h("output", null, yes ? answer : ""),
    );
  }
  try {
    const view = T.render(h(Form));
    const input = view.getByRole("textbox", { name: "Answer" });
    input.focus();
    T.fireEvent.change(input, { target: { value: "13" } });
    T.fireEvent.click(view.getByText("Credit"));
    assert.equal(view.getByRole("checkbox").checked, true);
    assert.equal(view.getByRole("status").textContent, "13");
    view.rerender(h(Form));
    assert.equal(view.getByRole("textbox"), input);
    assert.equal(w.document.activeElement, input);
    T.fireEvent.click(view.getByRole("checkbox"));
    assert.equal(view.getByRole("status").textContent, "");
    assert.deepEqual(errors, []);
  } finally {
    T.cleanup();
    w.close();
  }
}
async function main() {
  const esm = await import(
    pathToFileURL(directory("vjsdom") + "/index.mjs").href
  );
  assert.equal(esm.JSDOM, candidate.JSDOM);
  const expected = snapshot(control),
    actual = snapshot(candidate);
  for (const k of Object.keys(expected))
    assert.deepEqual(actual[k], expected[k], k);
  assert.deepEqual(await observe(candidate), await observe(control));
  await render();
  console.log(
    "Window, document, queries, mutations, print and React form checks passed",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
