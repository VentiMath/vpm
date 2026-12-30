"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { createRequire } = require("node:module");
const [prior] =
  require("../release-verification/2026-12-29-vtiptap.json").releases;
const version = "3.35.3";
const name = "vtiptap-starter-kit";
const firstArchives = [
  name,
  "vtiptap-extension-heading",
  "vtiptap-extension-horizontal-rule",
];
const host = { "@tiptap/core": version, "@tiptap/pm": version };
const shared = [
  "extensions",
  "extension-list",
  "extension-text",
  "extension-document",
  "extension-paragraph",
  "extension-hard-break",
].map((x) => "@tiptap/" + x);
const reused = [
  "bold",
  "blockquote",
  "code",
  "code-block",
  "italic",
  "link",
  "strike",
  "underline",
].map((x) => "vtiptap-extension-" + x);
// A public tag keeps its original dependency graph even as the local
// StarterKit replaces more of the editor's shared nodes.
const replacements = ["paragraph", "hard-break", "document", "text", "list"];
function forTag(tag) {
  const added = tag === name + "-" + version ? [] : replacements;
  const names = [
    ...firstArchives,
    ...added.map((slug) => "vtiptap-extension-" + slug),
  ];
  const externalPins = Object.fromEntries(
    shared
      .filter((pkg) => !names.includes(pkg.replace("@tiptap/", "vtiptap-")))
      .map((pkg) => [pkg, version]),
  );
  for (const pkg of reused) {
    const old = [prior, ...prior.helpers].find((x) => x.package === pkg);
    assert.equal(
      old.url,
      "https://github.com/VentiMath/vpm/releases/download/vtiptap-extensions-3.35.3/" +
        pkg +
        "-3.35.3.tgz",
    );
    externalPins[pkg] = old.url;
  }
  return { names, externalPins };
}
function check(dir, manager, run, { names, externalPins }) {
  const root = createRequire(path.join(dir, "package.json"));
  const load = createRequire(root.resolve(name));
  const modules = path.join(dir, "node_modules");
  const meta = (pkg) =>
    JSON.parse(fs.readFileSync(path.join(modules, pkg, "package.json")));
  for (const pkg of [
    ...Object.keys(host),
    ...Object.keys(externalPins),
    ...names,
  ]) {
    assert.equal(meta(pkg).version, version);
    const entry = pkg === "@tiptap/pm" ? "@tiptap/pm/state" : pkg;
    assert.equal(
      fs.realpathSync(load.resolve(entry)),
      fs.realpathSync(root.resolve(entry)),
      pkg,
    );
    const inner = createRequire(root.resolve(entry));
    for (const spec of ["@tiptap/core", "@tiptap/pm/state"]) {
      assert.equal(
        fs.realpathSync(inner.resolve(spec)),
        fs.realpathSync(root.resolve(spec)),
        pkg + " shares " + spec,
      );
    }
  }
  for (const id of [...names, ...reused])
    assert.throws(() => load.resolve(id.replace("vtiptap-", "@tiptap/")), {
      code: "MODULE_NOT_FOUND",
    });
  const consumer = path.join(
    __dirname,
    "../../packages",
    name,
    "test/consumer.mts",
  );
  for (const suffix of ["mts", "cts"])
    fs.copyFileSync(consumer, path.join(dir, "consumer." + suffix));
  fs.writeFileSync(
    path.join(dir, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        noEmit: true,
        module: "NodeNext",
        target: "es2022",
        types: [],
      },
    }),
  );
  run(path.resolve(__dirname, "../../node_modules/.bin/tsc"), ["-p", "."], dir);
  for (const runtime of ["node", "bun"])
    run(runtime, [path.join(__dirname, "starter-kit-contract.cjs")], dir, {
      VPM_INSTALL: dir,
    });
  process.stdout.write(
    run("node", [path.join(__dirname, "starter-kit-browser.cjs")], dir, {
      VPM_INSTALL: dir,
    }),
  );
  console.log(
    manager +
      `: shared runtime, ${names.length - 1 + reused.length} VPM extensions, strict types, ESM and CommonJS passed`,
  );
}
module.exports = { ...forTag(), host, check, forTag };
