"use strict";
// Hold the extension set constant and use each core's real PM host.
const { pm, place } = require("./closure.cjs");
const fs = require("node:fs"),
  path = require("node:path"),
  { createRequire } = require("node:module");
const packages = path.resolve(__dirname, "../../packages");
const kit = "vtiptap-starter-kit";
const names = [
  kit,
  ...Object.keys(
    require(path.join(packages, kit, "package.json")).dependencies,
  ),
  ...[
    "task-list",
    "task-item",
    "text-align",
    "typography",
    "image",
    "highlight",
    "superscript",
    "subscript",
  ].map((n) => "vtiptap-extension-" + n),
];
function setup(own) {
  const root = fs.mkdtempSync(
    path.join(__dirname, "node_modules/.core-check-"),
  );
  const load = createRequire(path.join(root, "app.cjs"));
  const close = () => fs.rmSync(root, { recursive: true, force: true });
  try {
    for (const name of names) place(root, name);
    if (own) {
      for (const name of pm) place(root, name);
      place(root, "vtiptap-core", "@tiptap/core");
      // Existing extensions import the PM peer under its original name.
      fs.symlinkSync(
        path.join(root, "node_modules/vtiptap-pm"),
        path.join(root, "node_modules/@tiptap/pm"),
        "junction",
      );
    }
    const { Editor } = load("@tiptap/core");
    const extra = (key) => load("vtiptap-extension-" + key).default;
    const extensions = [
      load(kit).StarterKit.configure({
        trailingNode: false,
        link: { openOnClick: false },
      }),
      extra("task-list"),
      extra("task-item").configure({ nested: true }),
      extra("text-align").configure({ types: ["heading", "paragraph"] }),
      ...["image", "highlight", "subscript", "superscript", "typography"].map(
        extra,
      ),
    ];
    return { Editor, extensions, load, close };
  } catch (err) {
    close();
    throw err;
  }
}
function environment() {
  const {
    JSDOM,
  } = require("../prosemirror-view-conformance/node_modules/jsdom");
  const { window } = new JSDOM("<main></main>", { pretendToBeVisual: true });
  // Bun runs later suites in this process. A closed window still makes
  // browser detection succeed, and some runtimes supply native accessors.
  const original = new Map();
  function close() {
    if (!original.size) return;
    try {
      window.close();
    } finally {
      for (const [key, descriptor] of original) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else delete globalThis[key];
      }
      original.clear();
    }
  }
  try {
    for (const k of [
      "window",
      "document",
      "MutationObserver",
      "Node",
      "Element",
      "HTMLElement",
      "getComputedStyle",
      "DOMParser",
      "KeyboardEvent",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "navigator",
    ]) {
      original.set(k, Object.getOwnPropertyDescriptor(globalThis, k));
      Object.defineProperty(globalThis, k, {
        value: window[k],
        configurable: true,
        writable: true,
      });
    }
    return { window, close };
  } catch (error) {
    close();
    throw error;
  }
}
module.exports = { setup, environment, names };
