"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const { compile, clean } = require("../platform-types.cjs");
const config = require("./release.cjs");

function graph(dir, manager) {
  const root = createRequire(path.join(dir, "package.json"));
  const vite = createRequire(root.resolve("vtailwindcss-vite"));
  assert.equal(vite.resolve("vtailwindcss-node"), root.resolve("vtailwindcss-node"));
  for (const pkg of ["node", "vite", "typography"]) {
    assert.ok(!fs.existsSync(path.join(dir, "node_modules/@tailwindcss", pkg)));
  }
  for (const [pkg, version] of Object.entries(config.peers)) {
    const file = path.join(dir, "node_modules", pkg, "package.json");
    assert.equal(JSON.parse(fs.readFileSync(file)).version, version, pkg);
  }
  require("./mapping-pins.cjs").check(dir, manager);
}

async function installed(dir, manager, run, installOnly) {
  graph(dir, manager);
  const files = [];
  for (const name of config.names.slice(0, 3)) {
    const dest = path.join(dir, name + ".cts");
    fs.copyFileSync(path.join(__dirname, "../../packages", name, "test/types.ts"), dest);
    files.push(dest);
  }
  const moduleFile = path.join(dir, "styles.mts");
  fs.writeFileSync(moduleFile, `
    import type { Config } from "tailwindcss";
    import { compile } from "vtailwindcss-node";
    import plugin from "vtailwindcss-vite";
    import typography from "vtailwindcss-typography";
    const config: Config = { plugins: [typography] };
    plugin({ optimize: { minify: true } });
    compile("@tailwind utilities;", { base: ".", onDependency() {} });
  `);
  for (const mode of ["NodeNext", "Bundler"]) {
    clean(compile({
      compilerOptions: {
        target: "ES2022", types: [], strict: true, noEmit: true,
        module: mode === "Bundler" ? "ESNext" : "NodeNext", moduleResolution: mode,
      },
      files: mode === "Bundler" ? [moduleFile] : [...files, moduleFile],
    }));
  }
  fs.copyFileSync(path.join(__dirname, "vite/site.mjs"), path.join(dir, "site.mjs"));
  for (const runtime of ["node", "bun"]) {
    const env = { VPM_INSTALL: dir, VPM_TYPOGRAPHY_INSTALL: dir };
    for (const script of ["node.cjs", "vite/contract.mjs", "../tailwindcss-typography-conformance/contract.cjs"]) {
      process.stdout.write(run(runtime, [path.resolve(__dirname, script)], dir, env));
    }
    process.stdout.write(run(runtime, ["site.mjs"], dir));
  }
  if (manager === "npm" && !installOnly) {
    const browser = path.resolve(__dirname, "../tailwindcss-typography-conformance/browser.cjs");
    process.stdout.write(run("node", [browser], dir, { VPM_TYPOGRAPHY_INSTALL: dir }));
  }
  console.log(manager, "verified the installed Tailwind stack, engine peers and shared source maps");
}
module.exports = Object.assign(installed, { graph });
