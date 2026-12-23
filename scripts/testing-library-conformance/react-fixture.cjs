"use strict";
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { createRequire } = require("node:module");
const { JSDOM } = require("jsdom");
const reference = createRequire(__dirname + "/react-control/package.json");
const name = "vtesting-library-react";
function fixture() {
  const { window } = new JSDOM("<!doctype html><body></body>", {
    url: "https://example.test",
    pretendToBeVisual: true,
  });
  for (const key of [
    "document",
    "window",
    "HTMLElement",
    "Element",
    "DocumentFragment",
    "MutationObserver",
    "navigator",
    "Node",
    "Event",
    "getComputedStyle",
    "requestAnimationFrame",
    "cancelAnimationFrame",
  ])
    Object.defineProperty(globalThis, key, {
      value: window[key],
      configurable: true,
      writable: true,
    });
  let root = process.env.VPM_LEAF_INSTALL,
    temporary;
  // Give the workspace package private peer links without installing React in VPM.
  if (!root) {
    root = temporary = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-render-"));
    const mods = root + "/node_modules/",
      target = mods + name,
      src = path.resolve(__dirname, "../../packages", name);
    fs.mkdirSync(target, { recursive: true });
    for (const file of fs.readdirSync(src))
      if (/\.([cm]js|json)$/.test(file))
        fs.copyFileSync(src + "/" + file, target + "/" + file);
    for (const peer of ["react", "react-dom"])
      fs.symlinkSync(
        path.dirname(reference.resolve(peer + "/package.json")),
        mods + peer,
        "junction",
      );
    fs.symlinkSync(
      path.resolve(src, "../vtesting-library-dom"),
      mods + "vtesting-library-dom",
      "junction",
    );
  }
  const consumer = createRequire(root + "/package.json");
  return {
    window,
    consumer,
    reference,
    name,
    subject(key) {
      const load = key === name ? consumer : reference;
      return {
        lib: load(key + "/pure"),
        react: load("react"),
        client: load("react-dom/client"),
      };
    },
    close() {
      window.close();
      if (temporary) fs.rmSync(temporary, { recursive: true, force: true });
    },
  };
}
module.exports = fixture;
