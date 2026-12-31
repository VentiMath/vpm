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
  const deps = Object.fromEntries(
    [...packages, ...peers].map((name) => [name, pack(name)]),
  );
  const pins = {
    ...deps,
    "@tiptap/pm": deps["vtiptap-pm"],
    "@tiptap/core": deps["vtiptap-core"],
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
