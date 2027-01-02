"use strict";
const { fixture } = require("./fixture.cjs");
const fs = require("node:fs"),
  path = require("node:path");
const digest = (s) =>
  require("node:crypto").createHash("sha256").update(s).digest("hex");
function median(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b),
    i = sorted.length >> 1;
  return (sorted[i] + sorted[(sorted.length - 1) >> 1]) / 2;
}
function measure(pkg, setup = fixture, directory = __dirname) {
  const fixtureDir = path.basename(directory);
  setup(
    pkg,
    ({
      base,
      upstream,
      reference,
      meta,
      tsc,
      prepare,
      workload,
      controlDir = directory,
      consumer = "consumer.mts",
      entries,
      note,
    }) => {
      const copies = 12;
      const sides = {
        reference: prepare("first", reference, false, copies),
        candidate: prepare("second", base, false, copies),
        control: prepare("third", reference, false, copies),
      };
      const result = {
        date: new Date().toISOString().slice(0, 10),
        node: process.version,
        typescript: tsc.version,
        reference: upstream.name + "@" + upstream.version,
        candidate: pkg,
        copies,
        hashes: {
          workload: digest(workload),
          fixture: digest(fs.readFileSync(path.join(directory, "fixture.cjs"))),
          dependencies: digest(
            fs.readFileSync(path.join(controlDir, "package-lock.json")),
          ),
        },
        cases: {},
      };
      for (const [name, dir, file] of [
        ["reference", reference, meta.types],
        ["candidate", base, "index.d.ts"],
      ]) {
        const declarations =
          ["vbun-types", "vthree-types", "vundici-types"].includes(pkg) && name === "reference"
            ? fs
                .readdirSync(dir, { recursive: true })
                .filter(
                  (f) => f.endsWith(".d.ts") && !f.includes("node_modules"),
                )
                .sort()
            : (entries ?? [file]);
        const content = Buffer.concat(
          declarations.map((f) => fs.readFileSync(path.resolve(dir, f))),
        );
        result.hashes[name] = digest(content);
        result[name + "Bytes"] = content.length;
      }
      const rows = [];
      for (const skip of [true, false]) {
        const label = skip
          ? "Skip library checking"
          : "Strict library checking";
        const run = (side) => sides[side]("Bundler", skip);
        // Compile once per side before the recorded fresh compiler processes.
        run("reference");
        run("candidate");
        const samples = [];
        for (const order of [
          ["reference", "control"],
          ["candidate", "reference"],
          ["reference", "candidate"],
          ["reference", "candidate"],
          ["candidate", "reference"],
          ["control", "reference"],
        ]) {
          const pair = { order };
          for (const side of order) pair[side] = run(side);
          samples.push(pair);
        }
        const actual = samples.filter((p) => p.candidate);
        const ratio = (p) =>
          100 * ((p.candidate || p.control).wallMs / p.reference.wallMs - 1);
        const noise = Math.max(
          2,
          ...samples.filter((p) => p.control).map((p) => Math.abs(ratio(p))),
        );
        const delta = actual.map(ratio);
        const verdict = delta.every((v) => v > noise)
          ? "longer"
          : delta.every((v) => v < -noise)
            ? "shorter"
            : "inconclusive";
        const stats = (side) => ({
          wallMs: median(actual.map((p) => p[side].wallMs)),
          memoryK: median(actual.map((p) => p[side].memoryK)),
        });
        const old = stats("reference"),
          own = stats("candidate");
        result.cases[label] = { samples, old, own, noise, verdict };
        rows.push(
          [
            label,
            Math.round(old.wallMs),
            Math.round(own.wallMs),
            median(delta).toFixed(1) + "%",
            noise.toFixed(1) + "%",
            verdict,
          ].join(" | "),
        );
      }
      const dir = path.join(base, "bench");
      fs.writeFileSync(
        path.join(dir, "samples.json"),
        JSON.stringify(result, null, 2) + "\n",
      );
      const report = [
        "# " + pkg + " compiler measurements",
        "",
        "Run `node scripts/" +
          fixtureDir +
          "/measure.cjs " +
          pkg +
          "` after [installing the fixture](" +
          path.relative(dir, directory).split(path.sep).join("/") +
          ").",
        "",
        "TypeScript " +
          tsc.version +
          " checked twelve copies of the same [consumer](../test/" +
          consumer +
          ") using bundler resolution. Each measurement starts a new compiler process. Only the selected declarations change. The reference is " +
          result.reference +
          " (" +
          result.referenceBytes +
          " bytes). The VPM declaration is " +
          result.candidateBytes +
          " bytes.",
        "",
        ...(note ? [note, ""] : []),
        "Mode | Reference ms | VPM ms | Paired change | Control spread | Wall time",
        "--- | ---: | ---: | ---: | ---: | ---",
        ...rows,
        "",
        "The times are medians of four comparisons in balanced order after warmup. The percentage is the median paired change. Two same-package pairs estimate noise with a 2% floor. A direction requires all four comparisons to clear that spread. [Samples](samples.json) include compiler diagnostics. These times include process startup and say nothing about browser runtime or the duration of a full build.",
        "",
      ].join("\n");
      fs.writeFileSync(path.join(dir, "README.md"), report);
      console.log(report);
    },
  );
}
module.exports = measure;
if (require.main === module) measure(process.argv[2]);
