"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { compiler } = require("../platform-types.cjs");
const { pkg, control, inputs } = require("./declarations.cjs");
const median = (xs) => {
  const ordered = xs.slice().sort((a, b) => a - b);
  const half = Math.floor(xs.length / 2);
  return (ordered[half] + ordered[ordered.length - 1 - half]) / 2;
};
function run(id) {
  const ts = compiler(),
    out = path.join(pkg(id), "bench");
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-ts-firebase-"));
  const report = {
    id,
    recorded: new Date().toISOString(),
    node: process.version,
    system: [os.platform(), os.arch(), os.cpus()[0].model],
    typescript: ts.version,
    hashes: {},
    versions: {},
    workloads: {},
  };
  const summary = [];
  try {
    for (const [name, base] of [
      ["npm", control(id)],
      ["vpm", pkg(id)],
    ]) {
      const dir = path.join(work, name);
      fs.mkdirSync(dir);
      const nodeModules = path.join(dir, "node_modules");
      if (name === "npm")
        fs.symlinkSync(path.resolve(base, "../.."), nodeModules, "junction");
      else {
        fs.mkdirSync(nodeModules);
        for (const key of new Set([id, "app-types"]))
          fs.symlinkSync(
            pkg(key),
            path.join(nodeModules, "vfirebase-" + key),
            "junction",
          );
      }
      report.versions[name] = require(path.join(base, "package.json")).version;
      const source = inputs(id, name === "npm").split("// @ts-expect-error")[0];
      fs.writeFileSync(path.join(dir, "consumer.ts"), source);
      const hash = (buf) => createHash("sha256").update(buf).digest("hex");
      report.hashes[name + "/consumer.ts"] = hash(source);
      for (const key of new Set([id, "app-types"])) {
        const loc = name === "npm" ? control(key) : pkg(key);
        for (const file of fs
          .readdirSync(loc)
          .filter((x) => x.endsWith(".d.ts")))
          report.hashes[name + "/" + key + "/" + file] = hash(
            fs.readFileSync(path.join(loc, file)),
          );
      }
    }
    for (const strict of [false, true]) {
      const title = strict ? "Strict" : "App settings";
      const config = {
        compilerOptions: {
          types: [],
          moduleResolution: "Bundler",
          module: "ESNext",
          target: "ESNext",
          lib: ["ESNext", "DOM", "DOM.Iterable"],
          noEmit: true,
          strict,
          skipLibCheck: !strict,
        },
        files: ["consumer.ts"],
      };
      const samples = { config, pairs: [], controls: [] };
      report.workloads[title] = samples;
      function measure(name) {
        const cwd = path.join(work, name);
        const start = performance.now();
        const result = execFileSync(
          process.execPath,
          [
            ts.path,
            "-p",
            "tsconfig.json",
            "--extendedDiagnostics",
            "--pretty",
            "false",
          ],
          { encoding: "utf8", cwd },
        );
        const elapsed = performance.now() - start;
        function read(label) {
          const m = result.match(
            new RegExp("^" + label + ":\\s+([\\d.]+)", "m"),
          );
          assert.ok(m, label);
          return Number(m[1]);
        }
        return {
          name,
          wallMs: elapsed,
          files: read("Files"),
          types: read("Types"),
          instantiations: read("Instantiations"),
          memoryK: read("Memory used"),
        };
      }
      for (const name of ["npm", "vpm"]) {
        fs.writeFileSync(
          path.join(work, name, "tsconfig.json"),
          JSON.stringify(config),
        );
        measure(name);
      }
      // ABBA order balances first/second position. Identical pairs estimate noise.
      for (const order of ["nv", "vn", "nn", "vn", "nv", "nn"]) {
        const pair = [...order].map((k) => measure(k === "n" ? "npm" : "vpm"));
        (order === "nn" ? samples.controls : samples.pairs).push(pair);
      }
      const row = (name) => samples.pairs.flat().filter((x) => x.name === name);
      const time = (name) => median(row(name).map((x) => x.wallMs)).toFixed(1);
      const drift = Math.max(
        ...samples.controls.map(
          ([a, b]) => (100 * Math.abs(a.wallMs - b.wallMs)) / a.wallMs,
        ),
      );
      summary.push(
        [
          title,
          time("npm"),
          time("vpm"),
          row("npm")[0].files,
          row("vpm")[0].files,
          drift.toFixed(1) + "%",
        ].join(" | "),
      );
    }
    fs.writeFileSync(
      path.join(out, "samples.json"),
      JSON.stringify(report, null, 2) + "\n",
    );
    const md = [
      "# vfirebase-" + id + " compiler measurements",
      "",
      "TypeScript " +
        ts.version +
        " checked the same positive consumer calls against VentiMath's @firebase/" +
        id +
        " " +
        report.versions.npm +
        " and vfirebase-" +
        id +
        " " +
        report.versions.vpm +
        ".",
      "",
      "| Mode | npm ms | VPM ms | npm files | VPM files | Max control gap |",
      "| --- | ---: | ---: | ---: | ---: | ---: |",
      ...summary.map((r) => "| " + r + " |"),
      "",
      "App settings skip library checks. Strict mode checks declarations too. Both use bundler resolution. Medians include compiler startup in four fresh-process pairs with alternating order after warmup. Two npm versus npm pairs estimate timing noise. File counts include standard libraries.",
      "",
      "These are isolated checks of the supported API. Timings do not predict full application builds or runtime speed. See [all samples](samples.json).",
      "",
      "Install both [comparison fixtures](../../../scripts/firebase-client-conformance), then run `node packages/vfirebase-" +
        id +
        "/bench/run.cjs` from the repository root.",
      "",
    ].join("\n");
    fs.writeFileSync(path.join(out, "README.md"), md);
    console.log(summary.join("\n"));
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}
module.exports = run;
