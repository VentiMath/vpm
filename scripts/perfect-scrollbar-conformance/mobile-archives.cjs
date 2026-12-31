"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { compile, clean } = require("../platform-types.cjs");
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "vmobile-install-"));
const pkg = path.resolve(__dirname, "../../packages/vmobile-detect");
function run(cwd, command, args, env = {}) {
  return execFileSync(command, args, {
    cwd,
    encoding: "utf8",
    timeout: 90000,
    env: {
      ...process.env,
      npm_config_cache: path.join(scratch, "npm-cache"),
      BUN_INSTALL_CACHE_DIR: path.join(scratch, "bun-cache"),
      ...env,
    },
  });
}
try {
  const [archive] = JSON.parse(
    run(scratch, "npm", ["pack", pkg, "--ignore-scripts", "--json"]),
  );
  assert.deepEqual(archive.files.map((f) => f.path).sort(), [
    "LICENSE",
    "PROVENANCE.json",
    "README.md",
    "index.d.ts",
    "index.js",
    "package.json",
  ]);
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(scratch, manager);
    fs.mkdirSync(dir);
    fs.writeFileSync(
      path.join(dir, "package.json"),
      JSON.stringify({
        name: "scroll-caller",
        private: true,
        dependencies: { "vmobile-detect": "file:../" + archive.filename },
      }),
    );
    const npm = manager === "npm",
      flags = npm
        ? ["--no-audit", "--no-fund", "--ignore-scripts"]
        : ["--ignore-scripts"];
    run(dir, manager, ["install", ...flags]);
    const lock = path.join(dir, npm ? "package-lock.json" : "bun.lock");
    const before = fs.readFileSync(lock);
    fs.rmSync(path.join(dir, "node_modules"), { recursive: true });
    run(
      dir,
      manager,
      npm ? ["ci", ...flags] : ["install", "--frozen-lockfile", ...flags],
    );
    assert.deepEqual(fs.readFileSync(lock), before);
    const entry = path.join(dir, "node_modules/vmobile-detect/index.js");
    assert.deepEqual(
      fs.readFileSync(entry),
      fs.readFileSync(path.join(pkg, "index.js")),
    );
    fs.writeFileSync(
      path.join(dir, "client.mjs"),
      `import Detector from 'vmobile-detect';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
assert.equal(Detector, createRequire(import.meta.url)('vmobile-detect'));
assert.equal(new Detector('Mozilla/5.0 (X11; Linux x86_64)').mobile(),null);
assert.ok(new Detector('Mozilla/5.0 (Linux; Android 10; K)').mobile());`,
    );
    for (const runtime of ["node", "bun"]) {
      run(dir, runtime, ["client.mjs"]);
      run(dir, runtime, [path.join(__dirname, "mobile-check.cjs")], {
        VPM_MOBILE_ENTRY: entry,
      });
    }
    const file = path.join(dir, "consumer.mts");
    fs.writeFileSync(
      file,
      `import MobileDetect from 'vmobile-detect';
const detector = typeof window === 'undefined' ? null : new MobileDetect(window.navigator.userAgent);
const result: string | null | undefined = detector?.mobile();
const native: boolean = Boolean(result) || (typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0));
// @ts-expect-error a device database is outside the API
detector?.phone();`,
    );
    for (const bundler of [false, true])
      clean(
        compile({
          compilerOptions: {
            noEmit: true,
            strict: true,
            target: "ES2022",
            types: [],
            module: bundler ? "ESNext" : "NodeNext",
            moduleResolution: bundler ? "Bundler" : "NodeNext",
          },
          files: [file],
        }),
      );
  }
  console.log(
    "vmobile-detect: clean and locked npm/Bun archives, ESM, CommonJS, TS7 and installed decision matrices passed.",
  );
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
