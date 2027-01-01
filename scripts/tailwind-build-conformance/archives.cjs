"use strict";
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const workspace = path.resolve(__dirname, "../..");
const root = fs.realpathSync(
  fs.mkdtempSync(path.join(os.tmpdir(), "vpm-tailwind-")),
);
function run(bin, args, cwd = root) {
  return execFileSync(bin, args, {
    cwd,
    encoding: "utf8",
    timeout: 120000,
    env: { ...process.env, VPM_INSTALL: cwd },
  });
}
try {
  const packed = {},
    peers = {};
  function pack(name) {
    if (packed[name]) return;
    const dir = path.join(workspace, "packages", name);
    const meta = require(dir + "/package.json");
    const [info] = JSON.parse(
      run("npm", ["pack", dir, "--ignore-scripts", "--json"]),
    );
    assert.equal(info.name, name);
    assert.equal(info.version, meta.version);
    for (const file of info.files)
      assert.ok(!/^(test|bench|node_modules)\//.test(file.path));
    packed[name] = "file:../" + info.filename;
    for (const [dep, version] of Object.entries(meta.dependencies || {})) {
      assert.ok(dep.startsWith("v"));
      assert.equal(
        require(path.join(workspace, "packages", dep, "package.json")).version,
        version,
      );
      pack(dep);
    }
    Object.assign(peers, meta.peerDependencies);
  }
  const vite = process.argv[2] === "vite";
  const main = vite ? "vtailwindcss-vite" : "vtailwindcss-node";
  pack(main);
  if (vite) pack("vtailwindcss-typography");
  assert.deepEqual(peers, {
    tailwindcss: "4.3.5",
    lightningcss: "1.33.0",
    ...(vite ? { "@tailwindcss/oxide": "4.3.5", vite: "^8.0.0" } : {}),
  });
  if (vite) peers.vite = "8.4.6";
  for (const tool of ["npm", "bun"]) {
    const npm = tool === "npm",
      dir = path.join(root, tool);
    fs.mkdirSync(dir);
    const lock = path.join(dir, npm ? "package-lock.json" : "bun.lock");
    const flags = [
      "--ignore-scripts",
      ...(npm ? ["--no-audit", "--no-fund"] : []),
    ];
    const overrides = npm
      ? undefined
      : Object.fromEntries(Object.entries(packed).filter(([k]) => k !== main));
    fs.writeFileSync(
      dir + "/package.json",
      JSON.stringify({
        private: true,
        dependencies: { ...packed, ...peers },
        overrides,
      }),
    );
    fs.copyFileSync(
      path.join(workspace, "packages", main, "test/types.ts"),
      dir + "/check.ts",
    );
    fs.writeFileSync(
      dir + "/tsconfig.json",
      JSON.stringify({
        compilerOptions: {
          types: [],
          target: "es2022",
          module: "NodeNext",
          strict: true,
          noEmit: true,
        },
      }),
    );
    function verify() {
      const text = fs.readFileSync(lock, "utf8");
      for (const name of Object.keys(packed)) {
        assert.ok(
          !text.includes("/" + name + "/-/"),
          "registry resolution for " + name,
        );
        assert.ok(
          fs.existsSync(dir + "/node_modules/" + name + "/package.json"),
        );
      }
      assert.ok(!fs.existsSync(dir + "/node_modules/@tailwindcss/node"));
      assert.ok(!fs.existsSync(dir + "/node_modules/@tailwindcss/vite"));
      for (const runtime of ["node", "bun"]) {
        if (vite)
          run(runtime, [path.join(__dirname, "vite/contract.mjs")], dir);
        run(runtime, [path.join(__dirname, "node.cjs")], dir);
        run(
          runtime,
          [
            "--input-type=module",
            "-e",
            vite
              ? "import plugin from 'vtailwindcss-vite'; if(!Array.isArray(plugin())) throw Error('Missing Vite plugin')"
              : "import {compile} from 'vtailwindcss-node'; if(typeof compile !== 'function') throw Error('Missing export')",
          ],
          dir,
        );
      }
      run(path.join(workspace, "node_modules/.bin/tsc"), ["-p", "."], dir);
      return text;
    }
    run(tool, ["install", ...flags], dir);
    const before = verify();
    fs.rmSync(dir + "/node_modules", { recursive: true });
    run(
      tool,
      [...(npm ? ["ci"] : ["install", "--frozen-lockfile"]), ...flags],
      dir,
    );
    assert.equal(verify(), before);
    if (vite) {
      fs.copyFileSync(path.join(__dirname, "vite/site.mjs"), path.join(dir, "site.mjs"));
      for (const runtime of ["node", "bun"]) {
        process.stdout.write(run(runtime, ["site.mjs"], dir));
      }
    }
    console.log(
      tool,
      "fresh and locked installs passed on both runtimes with",
      Object.keys(packed).length,
      "local packages",
    );
  }
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
