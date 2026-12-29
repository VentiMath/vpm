"use strict";
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const assert = require("node:assert/strict");
const { root, compiler } = require("../platform-types.cjs");
const { run } = require("../build-types-conformance/fixture.cjs");
const controls = path.join(__dirname, "node_modules");
const packages = path.join(root, "packages");
module.exports = function fixture(pkg, action) {
  const base = path.join(packages, pkg);
  const { upstream } = require(path.join(base, "PROVENANCE.json"));
  const name = upstream.name.slice("@types/".length);
  const reference = path.join(controls, upstream.name);
  const meta = require(path.join(reference, "package.json"));
  assert.equal(meta.version, upstream.version);
  const dom = name === "react-dom";
  const entries = require(path.join(base, "package.json")).files.filter((s) =>
    s.endsWith(".d.ts"),
  );
  const consumer = "consumer.tsx";
  const workload = fs.readFileSync(path.join(base, "test", consumer), "utf8");
  const tsc = compiler();
  const tmp = fs.mkdtempSync(
    path.join(fs.realpathSync(os.tmpdir()), "vpm-jsx-"),
  );
  // Both timed sides use the same supporting types. The extra all-npm
  // control below is for conformance, outside the measurements.
  function prepare(id, dir, packed = false, copies = 1) {
    const cwd = path.join(tmp, id);
    fs.mkdirSync(cwd);
    const upstreamOnly = id === "registry";
    const peers = packed ? path.dirname(dir) : packages;
    const css = upstreamOnly
      ? path.join(controls, "csstype")
      : path.join(peers, "vcsstype");
    const react = dom
      ? upstreamOnly
        ? path.join(controls, "@types/react")
        : path.join(peers, "vreact-types")
      : dir;
    const paths = {};
    function map(key, folder, subs = []) {
      paths[key] = [path.join(folder, "index.d.ts")];
      for (const sub of subs)
        paths[key + "/" + sub] = [path.join(folder, sub + ".d.ts")];
    }
    map("csstype", css);
    map("react", react, ["jsx-runtime", "jsx-dev-runtime"]);
    if (!packed) {
      map("vcsstype", css);
      if (dom) map("vreact-types", react);
    }
    if (dom) map("react-dom", dir, ["client", "server"]);
    const files = [];
    for (let i = 0; i < copies; i++) {
      files.push("consumer-" + i + ".tsx");
      fs.writeFileSync(path.join(cwd, files[i]), workload);
    }
    // Resolve the public subpaths through the installed exports, separately
    // from the application's paths, with no workspace peer aliases.
    if (packed) {
      const smoke = path.join(path.dirname(peers), id + ".mts");
      fs.writeFileSync(
        smoke,
        entries
          .map((f, i) => {
            const key = pkg + (i ? "/" + f.slice(0, -5) : "");
            return "import type * as T" + i + ' from "' + key + '"';
          })
          .join("\n"),
      );
      files.push(smoke);
    }
    return function compile(mode = "Bundler", skip = false) {
      fs.writeFileSync(
        path.join(cwd, "tsconfig.json"),
        JSON.stringify({
          files,
          compilerOptions: {
            module: mode === "Bundler" ? "ESNext" : "NodeNext",
            moduleResolution: mode,
            jsx: mode === "Bundler" ? "react-jsx" : "react-jsxdev",
            paths,
            types: [],
            lib: ["ESNext", "DOM", "DOM.Iterable"],
            strict: true,
            skipLibCheck: skip,
            noEmit: true,
            target: "ESNext",
          },
        }),
      );
      const start = performance.now();
      const output = run(
        process.execPath,
        [
          tsc.path,
          "-p",
          "tsconfig.json",
          "--pretty",
          "false",
          "--listFiles",
          "--extendedDiagnostics",
        ],
        cwd,
      );
      const wallMs = performance.now() - start;
      const lines = output.split(/\r?\n/);
      const loaded = lines.filter(
        (p) => path.isAbsolute(p) && p.endsWith(".d.ts"),
      );
      for (const file of [
        path.join(css, "index.d.ts"),
        path.join(react, "index.d.ts"),
        ...entries.map((f) => path.join(dir, f)),
      ])
        assert(loaded.includes(file), "Missing " + file);
      for (const [file, folder] of [
        ["@types/react", react],
        ["@types/react-dom", dom ? dir : null],
        ["csstype", css],
      ]) {
        const src = path.join(controls, file);
        if (folder !== src)
          assert(
            !loaded.some((f) => f.startsWith(src + path.sep)),
            "unexpected " + file,
          );
      }
      const metric = (k) => {
        const num = parseFloat(
          lines.find((l) => l.startsWith(k + ":"))?.slice(k.length + 1),
        );
        assert(Number.isFinite(num), k);
        return num;
      };
      return {
        wallMs: +wallMs.toFixed(2),
        memoryK: metric("Memory used"),
        files: metric("Files"),
        checkMs: Math.round(1000 * metric("Check time")),
        instantiations: metric("Instantiations"),
      };
    };
  }
  const note =
    "Sizes sum the entry files used by this consumer. Both sides use vcsstype" +
    (dom ? " and vreact-types" : "") +
    ". The all-npm comparison runs separately from timing.";
  try {
    return action({
      tmp,
      base,
      upstream,
      reference,
      meta,
      tsc,
      prepare,
      consumer,
      entries,
      note,
      workload,
    });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
};
