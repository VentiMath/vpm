"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require(
  process.env.VPM_A11Y_JSDOM ||
    "../../../scripts/dom-accessibility-api-conformance/node_modules/jsdom",
);
const api = require("vdom-accessibility-api");
const {
  computeAccessibleName: name,
  computeAccessibleDescription: description,
  getRole,
  isDisabled,
  isInaccessible,
  isSubtreeInaccessible,
} = api;
function example(title, html, check) {
  test(title, () => {
    const page = new JSDOM("<!doctype html><body>" + html + "</body>");
    const doc = page.window.document;
    try {
      check(doc.body.firstElementChild, doc);
    } finally {
      page.window.close();
    }
  });
}

test("six named exports are available from ESM and CommonJS", async () => {
  const module = await import("vdom-accessibility-api");
  assert.equal(Object.keys(api).length, 6);
  for (const key of Object.keys(api)) assert.equal(module[key], api[key]);
});

example(
  "the same button can change locale, name and hidden state between reads",
  '<button aria-label="Undo"><svg aria-hidden="true"><title>Icon</title></svg>Back</button>',
  (button) => {
    assert.equal(name(button), "Undo");
    button.setAttribute("aria-label", "Rehacer");
    assert.equal(name(button), "Rehacer");
    button.removeAttribute("aria-label");
    assert.equal(name(button), "Back");
    button.hidden = true;
    assert.equal(name(button), "");
    assert.equal(name(button, { hidden: true }), "IconBack");
  },
);
example(
  "Napkin inline title and a nested status badge do not introduce a separator",
  '<a href="/learn"><span>Core</span><span><div><span>Read</span><span>Again</span></div></span></a>',
  (link) => {
    assert.equal(name(link), "CoreReadAgain");
    link.lastChild.style.display = "block";
    assert.equal(name(link), "Core ReadAgain");
  },
);
example(
  "self references, missing ids, repeated labels and cyclic ownership terminate",
  '<button id="act" aria-labelledby="act missing a.b a.b" aria-label="Read"></button><span id="a.b" aria-labelledby="act">Today</span>',
  (button, doc) => {
    assert.equal(name(button), "Read Today");
    button.removeAttribute("aria-labelledby");
    button.removeAttribute("aria-label");
    button.textContent = "Open ";
    button.setAttribute("aria-owns", "a.b");
    const text = doc.getElementById("a.b");
    text.removeAttribute("aria-labelledby");
    text.setAttribute("aria-owns", "act");
    assert.equal(name(button), "Open Today");
  },
);
example(
  "a directly hidden reference includes its whole label, a visible one excludes hidden descendants",
  '<button aria-labelledby="title"></button><span id="title" hidden>Page <b hidden>three</b></span>',
  (button, doc) => {
    assert.equal(name(button), "Page three");
    doc.getElementById("title").hidden = false;
    assert.equal(name(button), "Page");
  },
);
example(
  "description precedence and accessible name stay independent",
  '<input title="Title" aria-label="Answer" aria-describedby="one two" aria-description="Hint"><span hidden id="one">Integer</span><span id="two">only</span>',
  (el) => {
    assert.equal(name(el), "Answer");
    assert.equal(description(el), "Integer only");
    el.setAttribute("aria-describedby", "missing");
    assert.equal(description(el), "Hint");
    el.removeAttribute("aria-description");
    assert.equal(description(el), "Title");
  },
);
example(
  "a control in its own wrapping label is skipped, other values are read live",
  '<label>Score <input value="4"> of <input type="number" value="8"></label>',
  (label) => {
    const [field, max] = label.children;
    assert.equal(name(field), "Score of 8");
    max.value = "9";
    max.setAttribute("aria-valuenow", "9");
    assert.equal(name(field), "Score of 9");
  },
);
example(
  "ancestor exclusions, a visibility override and an injected subtree check",
  '<div aria-hidden="true"><button>Answer</button></div>',
  (el, doc) => {
    const button = el.firstElementChild;
    assert(isInaccessible(button));
    assert(!isSubtreeInaccessible(button));
    el.removeAttribute("aria-hidden");
    el.style.visibility = "hidden";
    button.style.visibility = "visible";
    assert(!isInaccessible(button));
    assert(
      isInaccessible(button, {
        isSubtreeInaccessible: (node) => node === doc.body,
      }),
    );
    el.style.display = "none";
    assert(isSubtreeInaccessible(el));
    assert(isInaccessible(button));
  },
);
example(
  "native, explicit and fallback roles and direct disabled state",
  '<div><input type="search"><select multiple></select><button disabled></button><span role="switch checkbox" aria-disabled="true"></span><img alt=""></div>',
  (root) => {
    assert.deepEqual(Array.from(root.children, getRole), [
      "searchbox",
      "listbox",
      "button",
      "switch",
      "presentation",
    ]);
    assert(isDisabled(root.children[2]));
    assert(isDisabled(root.children[3]));
    assert(!isDisabled(root.children[0]));
  },
);
example(
  "slotted text and label IDs stay scoped to their own root",
  '<div><span slot="body">Here</span></div><span id="t">Wrong</span>',
  (el) => {
    const shadow = el.attachShadow({ mode: "open" });
    shadow.innerHTML =
      '<button aria-labelledby="t"></button><span id="t"><slot name="body"></slot></span>';
    assert.equal(name(shadow.querySelector("button")), "Here");
  },
);
example(
  "style readers can opt into generated content without a global window",
  "<button>Next</button>",
  (button) => {
    const computedStyleSupportsPseudoElements = true;
    const getComputedStyle = (el, pseudo) => ({
      display: "inline",
      visibility: "visible",
      content:
        pseudo === "::before"
          ? '"Read"'
          : pseudo === "::after"
            ? '"today"'
            : "none",
    });
    assert.equal(
      name(button, { getComputedStyle, computedStyleSupportsPseudoElements }),
      "Read Next today",
    );
    assert.equal(
      name(button, {
        getComputedStyle,
        computedStyleSupportsPseudoElements: false,
      }),
      "Next",
    );
  },
);
example(
  "SVG title and multiple labels provide text independently of the current document",
  '<svg role="img"><title>Circle</title></svg><label for="q">Contest</label><label for="q">level</label><input id="q" type="text" />',
  (svg, doc) => {
    assert.equal(name(svg), "Circle");
    assert.equal(name(doc.getElementById("q")), "Contest level");
  },
);
