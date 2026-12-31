"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const root = path.resolve(__dirname, "../..");
const temp = fs.realpathSync(
  fs.mkdtempSync(path.join(os.tmpdir(), "vpm-editor-")),
);
const modules = path.join(__dirname, "node_modules");
const { pm, files } = require("./closure.cjs");
const packages = [...pm, "vtiptap-react", "vtiptap-core"];
const peers = [
  "react",
  "react-dom",
  "scheduler",
  "@types/react",
  "@types/react-dom",
  "csstype",
];
function run(bin, args, cwd = temp) {
  try {
    return execFileSync(bin, args, {
      cwd,
      encoding: "utf8",
      timeout: 90000,
      env: {
        ...process.env,
        VPM_TIPTAP_PACKED: "1",
        npm_config_cache: temp + "/cache",
        BUN_INSTALL_CACHE_DIR: temp + "/bcache",
      },
    });
  } catch (e) {
    console.error(e.stdout);
    throw e;
  }
}
function pack(name) {
  const own = packages.includes(name);
  const folder = path.join(own ? root + "/packages" : modules, name);
  const [asset] = JSON.parse(
    run("npm", ["pack", "--ignore-scripts", "--offline", "--json", folder]),
  );
  if (own)
    assert.deepEqual(
      asset.files.map((f) => f.path).sort(),
      ["package.json", ...files(name)].sort(),
    );
  return "file:../" + asset.filename;
}
const installed = require("./installed.cjs");
try {
  const { "vtiptap-core": core, ...deps } = Object.fromEntries(
    [...packages, ...peers].map((name) => [name, pack(name)]),
  );
  const pins = {
    ...deps,
    "@tiptap/pm": deps["vtiptap-pm"],
    "@tiptap/core": core,
  };
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(temp, manager);
    fs.mkdirSync(dir);
    const npm = manager === "npm";
    const meta = npm
      ? { dependencies: pins }
      : { dependencies: deps, overrides: pins };
    fs.writeFileSync(
      dir + "/package.json",
      JSON.stringify({ private: true, ...meta }),
    );
    installed.setup(dir);
    fs.writeFileSync(
      dir + "/shared-core.mjs",
      `import assert from "node:assert/strict";
import { createRequire } from "node:module";
import * as core from "@tiptap/core";
import * as adapter from "vtiptap-react";
const require = createRequire(import.meta.url);
for (const key of ["Editor", "Node", "Extension", "Mark"]) {
  assert.equal(typeof core[key], "function");
  assert.equal(core[key], adapter[key], key);
  assert.equal(core[key], require("@tiptap/core")[key], key);
  assert.equal(core[key], require("vtiptap-react")[key], key);
}
`,
    );
    let lock;
    for (const frozen of [false, true]) {
      if (frozen) fs.rmSync(dir + "/node_modules", { recursive: true });
      run(
        manager,
        [
          npm && frozen ? "ci" : "install",
          "--offline",
          "--ignore-scripts",
          ...(npm
            ? ["--no-audit", "--no-fund"]
            : frozen
              ? ["--frozen-lockfile"]
              : []),
        ],
        dir,
      );
      const next = fs.readFileSync(
        dir + (npm ? "/package-lock.json" : "/bun.lock"),
        "utf8",
      );
      if (frozen) assert.equal(next, lock);
      lock = next;
      assert.equal(
        require(dir + "/node_modules/@tiptap/pm/package.json").name,
        "vtiptap-pm",
      );
      assert.equal(
        require(dir + "/node_modules/@tiptap/core/package.json").name,
        "vtiptap-core",
      );
      assert.doesNotMatch(
        next,
        /"(?:node_modules\/)?(?:prosemirror-[^"]+|orderedmap|rope-sequence|w3c-keyname)"/,
      );
      assert.doesNotMatch(next, /prosemirror-tables/);
      // The app reaches Core via its React/extension peers. A second root
      // binding would install an independent set of extension constructors.
      assert.ok(!fs.existsSync(dir + "/node_modules/vtiptap-core"));
      for (const runtime of ["node", "bun"]) run(runtime, ["shared-core.mjs"], dir);
      installed.check(dir, run);
      console.log(
        manager,
        frozen ? "locked" : "fresh",
        "CJS, ESM, Node, Bun and both strict TS modes passed",
      );
    }
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
