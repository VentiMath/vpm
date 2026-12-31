"use strict";
process.env.NODE_ENV = "production";
require("../../../scripts/check-bun.cjs");
const { run } = require("../../../scripts/bench-process.cjs");
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  path = require("node:path");
const { createRequire } = require("node:module");
const root = path.resolve(__dirname, "..");
const relative = "../../scripts/tiptap-host-conformance/";
const dir = path.resolve(root, relative);
const control = createRequire(path.join(dir, "package.json"));
const upstream = "@tiptap/react",
  vpm = "vtiptap-react";
let dom, host, copy;
const roots = [];
function install(line) {
  if (host) return host;
  const { JSDOM } = require("../../vjsdom");
  dom = new JSDOM("<!doctype html><body></body>", { pretendToBeVisual: true });
  const w = dom.window;
  for (const k of [
    "window",
    "innerHeight",
    "innerWidth",
    "document",
    "HTMLElement",
    "Node",
    "Element",
    "MutationObserver",
    "DOMParser",
    "getComputedStyle",
    "requestAnimationFrame",
    "cancelAnimationFrame",
  ])
    Object.defineProperty(globalThis, k, {
      value: w[k],
      configurable: true,
      writable: true,
    });
  // Both lines use exactly the same React, core, PM and StarterKit controls.
  if (line === vpm) {
    copy = fs.mkdtempSync(path.join(dir, "node_modules/.vpm-react-"));
    for (const f of ["index.cjs", "binding.cjs"])
      fs.copyFileSync(path.join(root, f), path.join(copy, f));
  }
  const api = control(copy ? copy + "/index.cjs" : line);
  const { createElement: h } = control("react");
  const { createRoot } = control("react-dom/client");
  const { flushSync } = control("react-dom");
  const { StarterKit } = control("@tiptap/starter-kit");
  return (host = { api, h, createRoot, flushSync, StarterKit });
}
async function setup(line, kind) {
  const { api, h, createRoot, flushSync, StarterKit } = install(line);
  const target = document.body.appendChild(document.createElement("main"));
  const tree = createRoot(target);
  roots.push(tree);
  let current,
    updates = 0;
  const extensions = [StarterKit.configure({ trailingNode: false })];
  function Button() {
    const { editor } = api.useCurrentEditor();
    return h("button", { "aria-pressed": !!editor?.isActive("bold") });
  }
  function View() {
    const editor = api.useEditor({
      extensions,
      immediatelyRender: false,
      shouldRerenderOnTransaction: true,
      content: "<p><strong>one</strong> two three</p>",
      onUpdate() {
        updates++;
      },
    });
    current = editor;
    return h(
      api.EditorContext.Provider,
      { value: { editor } },
      h(Button),
      h(api.EditorContent, { editor }),
    );
  }
  const rerender = () => flushSync(() => tree.render(h(View)));
  rerender();
  const limit = Date.now() + 4000;
  while (
    (!current || !target.querySelector(".ProseMirror")) &&
    Date.now() < limit
  )
    await new Promise((resolve) => setTimeout(resolve, 2));
  await new Promise((resolve) => setTimeout(resolve, 10));
  const editor = current,
    button = target.querySelector("button");
  assert.equal(editor.getText(), "one two three");
  const dom = editor.view.dom;
  let bold = true;
  if (kind === "select")
    return () => {
      bold = !bold;
      flushSync(() => editor.commands.setTextSelection(bold ? 2 : 6));
      return (
        button.getAttribute("aria-pressed") === String(bold) &&
        editor === current
      );
    };
  if (kind === "edit")
    return () => {
      const before = updates;
      flushSync(() => editor.commands.insertContentAt(6, "x"));
      flushSync(() => editor.commands.undo());
      return (
        updates === before + 2 &&
        editor.state.doc.textContent === "one two three"
      );
    };
  return () => {
    rerender();
    return current === editor && current.view.dom === dom;
  };
}
run({
  root,
  upstream,
  vpm,
  files: [
    "index.cjs",
    "binding.cjs",
    "package.json",
    "PROVENANCE.json",
    "bench/compare.cjs",
    relative + "package-lock.json",
    "../vjsdom/package.json",
  ],
  cases: [
    ["Parent rerender", "parent"],
    ["Move selection and update toolbar", "select"],
    ["Type and undo", "edit"],
  ].map(([name, kind]) => ({
    name,
    make: (l) => setup(l, kind),
    validate: (value) => assert.equal(value, true, name),
  })),
  cleanup() {
    for (const r of roots) r.unmount();
    dom?.window.close();
    if (copy) fs.rmSync(copy, { recursive: true, force: true });
  },
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
