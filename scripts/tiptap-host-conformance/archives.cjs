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
const packages = [
  "vprosemirror-dropcursor",
  "vprosemirror-gapcursor",
  "vtiptap-pm",
  "vtiptap-react",
];
const peers = [
  "react",
  "react-dom",
  "scheduler",
  "@types/react",
  "@types/react-dom",
  "csstype",
  "@tiptap/core",
  "orderedmap",
  "rope-sequence",
  "w3c-keyname",
  ...Object.keys(
    require("../../packages/vtiptap-pm/package.json").dependencies,
  ).filter((n) => n.startsWith("prosemirror-")),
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
      ["package.json", ...require(folder + "/package.json").files].sort(),
    );
  return "file:../" + asset.filename;
}
function check(dir) {
  for (const runtime of ["node", "bun"])
    for (const mode of ["esm", "cjs"]) run(runtime, ["probe.cjs", mode], dir);
  for (const runtime of ["node", "bun"])
    run(
      runtime,
      [runtime === "bun" ? "test" : "--test", "./adapter.test.cjs"],
      dir,
    );
  for (const mode of ["NodeNext", "Bundler"]) {
    fs.writeFileSync(
      dir + "/tsconfig.json",
      JSON.stringify({
        compilerOptions: {
          module: mode === "NodeNext" ? mode : "ESNext",
          moduleResolution: mode,
          noEmit: true,
          strict: true,
          target: "ES2022",
          types: [],
        },
      }),
    );
    run(root + "/node_modules/.bin/tsc", ["-p", "."], dir);
  }
}
try {
  const deps = Object.fromEntries(
    [...packages, ...peers].map((name) => [name, pack(name)]),
  );
  const pins = { ...deps, "@tiptap/pm": deps["vtiptap-pm"] };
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
    for (const file of ["consumer.mts", "probe.cjs"])
      fs.copyFileSync(
        root + "/packages/vtiptap-pm/test/" + file,
        dir + "/" + file,
      );
    fs.copyFileSync(dir + "/consumer.mts", dir + "/consumer.cts");
    fs.copyFileSync(
      root + "/packages/vtiptap-react/test/adapter.test.cjs",
      dir + "/adapter.test.cjs",
    );
    for (const ext of ["mts", "cts"])
      fs.copyFileSync(
        root + "/packages/vtiptap-react/test/consumer.mts",
        dir + "/react." + ext,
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
      for (const omitted of [
        "changeset",
        "inputrules",
        "dropcursor",
        "gapcursor",
      ])
        assert.ok(!fs.existsSync(dir + "/node_modules/prosemirror-" + omitted));
      check(dir);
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
