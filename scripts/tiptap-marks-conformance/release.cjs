"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const { createRequire } = require("node:module");
const names = [
  "bold",
  "blockquote",
  "code",
  "code-block",
  "italic",
  "strike",
  "text-align",
  "underline",
  "task-list",
  "task-item",
  "highlight",
  "image",
  "typography",
  "superscript",
  "subscript",
  "link",
].map((name) => "vtiptap-extension-" + name);
const host = {
  "@tiptap/core": "3.35.3",
  "@tiptap/pm": "3.35.3",
  "@tiptap/starter-kit": "3.35.3",
};
function checkGraph(dir) {
  const root = createRequire(path.join(dir, "package.json"));
  for (const [pkg, v] of Object.entries(host)) {
    assert.equal(
      JSON.parse(
        fs.readFileSync(path.join(dir, "node_modules", pkg, "package.json")),
      ).version,
      v,
    );
  }
  for (const name of [...names, "@tiptap/starter-kit"]) {
    const consumer = createRequire(root.resolve(name));
    for (const spec of ["@tiptap/core", "@tiptap/pm/state"]) {
      assert.equal(
        fs.realpathSync(consumer.resolve(spec)),
        fs.realpathSync(root.resolve(spec)),
        name + " must share " + spec,
      );
    }
  }
}
function test(dir, manager, run) {
  checkGraph(dir);
  for (const name of names) {
    const slug = name.slice("vtiptap-extension-".length);
    fs.copyFileSync(
      path.join(__dirname, "../../packages", name, "test/consumer.mts"),
      path.join(dir, slug + ".mts"),
    );
  }
  fs.copyFileSync(
    path.join(__dirname, "release-editor.mts"),
    path.join(dir, "editor.mts"),
  );
  fs.writeFileSync(
    path.join(dir, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        noEmit: true,
        module: "preserve",
        moduleResolution: "bundler",
        target: "es2022",
        types: [],
      },
    }),
  );
  run(path.resolve(__dirname, "../../node_modules/.bin/tsc"), ["-p", "."], dir);
  const text = fs.readFileSync(path.join(dir, "editor.mts"), "utf8");
  fs.writeFileSync(path.join(dir, "editor.mjs"), text);
  for (const runtime of ["node", "bun"]) {
    run(runtime, ["editor.mjs"], dir);
    run(
      runtime,
      [
        "-e",
        `for(const name of ${JSON.stringify(names)})require("node:assert/strict").ok(require(name).default.name)`,
      ],
      dir,
    );
  }
  process.stdout.write(
    run("node", [path.join(__dirname, "release-browser.cjs")], dir, {
      VPM_INSTALL: dir,
    }),
  );
  console.log(
    manager +
      ": shared Tiptap 3.35.3 host, 16 installed extensions, strict consumer types, ESM and CommonJS passed",
  );
}
module.exports = { names, host, checkGraph, test };
