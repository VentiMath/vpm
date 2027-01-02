"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { compiler, root } = require("../platform-types.cjs");

const base = path.join(root, "packages/vundici-types/node24");
const modules = path.join(__dirname, "node_modules");
const reference = path.join(modules, "undici-types");
const meta = require(reference + "/package.json");
const node = path.join(modules, "@types/node");
assert.equal(require(node + "/package.json").version, "24.19.5");
assert.equal(meta.version, "7.24.6");

function fixture(pkg, action) {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "node24-web-"));
  const tsc = compiler();
  const workload = fs.readFileSync(path.join(base, "test/consumer.mts"), "utf8");
  function prepare(id, dir, dom = false, repeat = 1, installed = false) {
    const cwd = installed ? dir : path.join(tmp, id);
    const target = path.join(cwd, "node_modules/undici-types");
    if (!installed) {
      // A symlink to the control's Node tree would resolve the control's
      // adjacent Undici even in the candidate check.
      fs.cpSync(node, path.join(cwd, "node_modules/@types/node"), { recursive: true });
      if (dir)
        fs.cpSync(dir, target, {
          recursive: true,
          filter: (file) => !["test", "bench", "node_modules"].includes(path.basename(file)),
        });
    }
    const files = [];
    for (let i = 0; i < repeat; i++) {
      const name = "consumer-" + i + ".mts";
      fs.writeFileSync(path.join(cwd, name), workload);
      files.push(name);
    }
    if (!dom && (id === "narrow" || installed)) {
      fs.copyFileSync(path.join(base, "test/strict.mts"), path.join(cwd, "strict.mts"));
      files.push("strict.mts");
    }
    return function compile(mode = "NodeNext", skip = false) {
      const compilerOptions = {
        noEmit: true,
        strict: true,
        target: "ES2024",
        skipLibCheck: skip,
        lib: dom ? ["ES2024", "DOM", "DOM.Iterable"] : ["ES2024"],
        module: mode === "Bundler" ? "ESNext" : "NodeNext",
        moduleResolution: mode,
        types: ["node"],
      };
      fs.writeFileSync(path.join(cwd, "tsconfig.json"), JSON.stringify({ compilerOptions, files }));
      const start = performance.now();
      let output;
      try {
        output = execFileSync(
          process.execPath,
          [tsc.path, "-p", ".", "--pretty", "false", "--listFiles", "--extendedDiagnostics"],
          { cwd, encoding: "utf8", stdio: "pipe" },
        );
      } catch (error) {
        throw new Error(
          String(error.stdout)
            .split("\n")
            .filter((line) => line.includes("error TS"))
            .slice(0, 12)
            .join("\n") || String(error),
        );
      }
      const wall = performance.now() - start;
      const listed = output.split(/\r?\n/);
      assert(listed.includes(path.join(target, "index.d.ts")), "wrong Undici entry");
      assert(listed.includes(path.join(cwd, "node_modules/@types/node/index.d.ts")));
      assert.equal(
        listed.some((name) => name.endsWith("/lib.dom.d.ts")),
        dom,
      );
      const webFiles = listed.filter((file) => file.includes("/undici-types/"));
      if (dir !== reference) assert.equal(webFiles.length, 1);
      function metric(key) {
        const match = output.match(new RegExp("^" + key + ":\\s*([.0-9]+)", "m"));
        assert(match, key);
        return Number(match[1]);
      }
      return {
        wallMs: wall,
        memoryK: metric("Memory used"),
        files: metric("Files"),
        webFiles: webFiles.length,
        checkMs: Math.round(metric("Check time") * 1000),
        instantiations: metric("Instantiations"),
      };
    };
  }
  try {
    return action({
      base,
      tmp,
      reference,
      meta,
      upstream: meta,
      tsc,
      prepare,
      workload,
      note: "The same Node 24.19.5 declarations load a different web type provider in each trial. The no-DOM consumer exercises fetch, HTTP and worker messages.",
    });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
module.exports = { fixture };
