"use strict";
// Resolve both cores through one peer tree. Install only the listed VPM
// extension files in a private directory inside the pinned host fixture.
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
    for (const name of own ? [...names, "vtiptap-core"] : names) {
      const target = path.join(
        root,
        "node_modules",
        name === "vtiptap-core" ? "@tiptap/core" : name,
      );
      fs.mkdirSync(target, { recursive: true });
      const dir = path.join(packages, name);
      for (const f of [
        "package.json",
        ...require(path.join(dir, "package.json")).files,
      ])
        fs.copyFileSync(path.join(dir, f), path.join(target, f));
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
