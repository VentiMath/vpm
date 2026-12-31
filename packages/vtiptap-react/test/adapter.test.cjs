"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const h = require("react").createElement;
const { renderToString } = require("react-dom/server");
const api = require("vtiptap-react");
test("server output has only the host and no active editor", () => {
  function View() {
    const editor = api.useEditor({ immediatelyRender: false });
    assert.equal(editor, null);
    assert.equal(api.useCurrentEditor().editor, null);
    return h(api.EditorContent, { role: "presentation", editor });
  }
  assert.equal(renderToString(h(View)), '<div role="presentation"></div>');
});
test("context works across a wrapper and points to the shared core", async () => {
  const core = require("@tiptap/core");
  assert.equal(api.Editor, core.Editor);
  const esm = await import("vtiptap-react");
  assert.equal(esm.Editor, (await import("@tiptap/core")).Editor);
  for (const key of [
    "Node",
    "Extension",
    "getMarkRange",
    "isNodeSelection",
    "mergeAttributes",
  ])
    assert.equal(api[key], core[key]);
  function Read() {
    return api.useCurrentEditor().editor.label;
  }
  assert.equal(
    renderToString(
      h(
        api.EditorContext.Provider,
        { value: { editor: { label: "parent" } } },
        h(Read),
      ),
    ),
    "parent",
  );
});
test("upload wrapper has the marker and preserves local styling", () => {
  const html = renderToString(
    h(
      api.NodeViewWrapper,
      { className: "upload", style: { width: 88 } },
      "Upload",
    ),
  );
  assert.match(html, /data-node-view-wrapper=""/);
  assert.match(html, /class="upload"/);
  assert.match(html, /width:88px/);
  assert.match(html, /white-space:normal/);
});
test("atom views reject a changed node type and cannot update after destruction", () => {
  const attrs = { count: 1 },
    type = { name: "upload" };
  let node = { type, isAtom: true, nodeSize: 1, attrs };
  const editor = { isDestroyed: false };
  const dom = { nodeType: 1, classList: { toggle() {} }, contains: () => true };
  const calls = [];
  const view = {
    dom: { ownerDocument: { createElement: () => dom } },
    state: {
      doc: { nodeAt: () => node },
      tr: {
        delete: (a, b) => [a, b],
        setNodeMarkup: (pos, type, attrs) => [pos, attrs],
      },
    },
    dispatch: (tr) => calls.push(tr),
  };
  const render = api.ReactNodeViewRenderer(() => null);
  const instance = render({ node, editor, view, getPos: () => 3 });
  assert.equal(instance.dom, dom);
  assert.equal(instance.update({ ...node, type: {} }, [], null), false);
  assert.throws(() => render({ node: { isAtom: false } }), /atomic/);
  instance.selectNode();
  instance.deselectNode();
  instance.destroy();
  instance.destroy();
  assert.equal(instance.update(node, [], null), false);
  assert.deepEqual(calls, []);
});
