"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Schema } = require("@tiptap/pm/model");
const { dropCursor } = require("../index.cjs");
const schema = new Schema({
  nodes: {
    doc: { content: "paragraph+" },
    paragraph: { content: "text*" },
    text: {},
  },
});
function harness() {
  const handlers = new Map();
  const parent = {
    clientLeft: 1,
    clientTop: 2,
    offsetWidth: 200,
    offsetHeight: 100,
    scrollLeft: 3,
    scrollTop: 4,
    getBoundingClientRect() {
      return { left: 100, top: 80, width: 400, height: 200 };
    },
    appendChild(el) {
      this.line = el;
    },
  };
  const dom = {
    ownerDocument: {
      createElement() {
        return {
          ownerDocument: this,
          style: {},
          offsetParent: parent,
          setAttribute() {},
          remove() {
            parent.line = null;
          },
        };
      },
    },
    offsetWidth: 200,
    offsetHeight: 100,
    getBoundingClientRect: parent.getBoundingClientRect,
    addEventListener(k, f) {
      handlers.set(k, f);
    },
    removeEventListener(k, f) {
      assert.equal(f, handlers.get(k));
      handlers.delete(k);
    },
    parentNode: parent,
  };
  const view = {
    dom,
    editable: true,
    state: {
      doc: schema.node("doc", null, [
        schema.node("paragraph", null, [schema.text("math")]),
      ]),
    },
    posAtCoords: () => ({ pos: 4, inside: 0 }),
    coordsAtPos() {
      return { left: 150, top: 96, bottom: 136 };
    },
  };
  const control = dropCursor({ width: 2, color: false }).spec.view(view);
  return {
    parent,
    handlers,
    view,
    control,
    over() {
      handlers.get("dragover")({ clientX: 1, clientY: 1 });
    },
  };
}
test("inline coordinates honor scale, scroll and the border in the owning document", () => {
  const { parent, over, control, handlers } = harness();
  try {
    over();
    const { style } = parent.line;
    assert.deepEqual(
      [style.width, style.height, style.left, style.top],
      ["2px", "20px", "26px", "10px"],
    );
    assert.equal(style.backgroundColor, undefined);
    const ref = parent.line;
    over();
    assert.equal(ref, parent.line);
  } finally {
    control.destroy();
  }
  assert.equal(parent.line, null);
  assert.equal(handlers.size, 0);
});
test("clear immediately on missed hit, read-only transition and a shorter document", () => {
  const { parent, over, control, view } = harness();
  try {
    over();
    const original = view.posAtCoords;
    view.posAtCoords = () => null;
    over();
    assert.equal(parent.line, null);
    view.posAtCoords = original;
    over();
    view.editable = false;
    control.update(view, view.state);
    assert.equal(parent.line, null);
    view.editable = true;
    over();
    const before = view.state;
    view.state = { doc: schema.topNodeType.createAndFill() };
    control.update(view, before);
    assert.equal(parent.line, null);
  } finally {
    control.destroy();
  }
});
