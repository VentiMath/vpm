"use strict";
// The frontend worker bundles the DOM entry once and loads the CommonJS
// result from below node_modules. A source-only check misses resolution
// failures when bare package imports are left external to that bundle.
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { createRequire } = require("node:module");
async function check() {
  const root = process.env.VPM_LEAF_INSTALL;
  assert.ok(root, "Run through leaf-archives.cjs after a clean install");
  // A macOS temp path may start with /var while Bun resolves /private/var.
  const mods = fs.realpathSync(path.join(root, "node_modules"));
  function requireInstalled(file) {
    assert.ok(
      fs.realpathSync(file).startsWith(mods + path.sep),
      "Outside clean install: " + file,
    );
  }
  const home = fs.mkdtempSync(path.join(mods, ".window-"));
  try {
    const consumer = createRequire(path.join(root, "package.json"));
    const packages = new Set();
    function verify(name) {
      if (packages.has(name)) return;
      const file = consumer.resolve(name + "/package.json");
      const meta = consumer(file);
      assert.equal(meta.name, name);
      assert.ok(name.startsWith("v"));
      requireInstalled(file);
      packages.add(name);
      for (const [child, version] of Object.entries(meta.dependencies ?? {})) {
        assert.equal(
          createRequire(file).resolve(child),
          consumer.resolve(child),
        );
        // Source archives declare exact versions. Release archives pin
        // the same files by URL, including the resolved child version.
        const resolved = consumer(child + "/package.json").version;
        const tag = process.env.VPM_JSDOM_RELEASE;
        if (tag) {
          const base = "https://github.com/VentiMath/vpm/releases/download/";
          assert.equal(version, base + tag + "/" + child + "-" + resolved + ".tgz");
        } else {
          assert.equal(resolved, version);
        }
        verify(child);
      }
    }
    verify("vjsdom");
    assert.equal(fs.existsSync(path.join(mods, "jsdom")), false);
    // Bun's runner resolves the ESM export even though it emits CommonJS.
    // Check both resolver paths against the installed archives.
    const entries = new Set([
      Bun.resolveSync("vjsdom", root),
      consumer.resolve("vjsdom"),
    ]);
    for (const entry of entries) {
      requireInstalled(entry);
      await checkEntry(entry, home);
    }
    console.log(
      packages.size,
      "VPM packages resolved from the consumer. External Bun bundles, isolated print windows and trusted scripts passed.",
    );
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
}
async function checkEntry(entry, home) {
  const output = await Bun.build({
    entrypoints: [entry],
    target: "bun",
    format: "cjs",
    packages: "external",
    outdir: home,
    naming: path.basename(entry) + ".cjs",
  });
  if (!output.success)
    throw new AggregateError(output.logs, "DOM bundle failed");
  const { JSDOM } = require(output.outputs[0].path);
  const main = new JSDOM("<p>Practice</p>", {
      url: "http://localhost:3000",
      pretendToBeVisual: true,
    }),
    print = new JSDOM();
  try {
    if (process.env.VPM_JSDOM_RELEASE !== "vjsdom-31.3.0") {
      const {document, CSS} = main.window;
      const heading = document.createElement("h2");
      heading.id = "2:title";
      document.body.append(heading);
      assert.equal(document.querySelector("#" + CSS.escape(heading.id)),heading);
      assert.equal(main.window.getComputedStyle(heading).writingMode,"horizontal-tb");
      document.body.style.writingMode = "vertical-rl";
      assert.equal(main.window.getComputedStyle(heading).writingMode,"vertical-rl");
      heading.remove();
    }
    const node = main.window.document.querySelector("p");
    print.window.document.write("<main></main>");
    print.window.document.close();
    const sheet = print.window.document.querySelector("main");
    sheet.append(print.window.document.importNode(node, true));
    assert.equal(sheet.innerHTML, "<p>Practice</p>");
    assert.equal(node.ownerDocument, main.window.document);
    assert.equal(sheet.firstChild.ownerDocument, print.window.document);
    assert.equal(print.window.getComputedStyle(sheet).display, "block");
    checkTrustedScript(JSDOM);
  } finally {
    main.window.close();
    print.window.close();
  }
}
function checkTrustedScript(JSDOM) {
  const room = new JSDOM("<input>", { runScripts: "outside-only" });
  try {
    room.window.eval("document.querySelector('input').value='7'");
    assert.equal(room.window.document.querySelector("input").value, "7");
  } finally {
    room.window.close();
  }
}
check().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
