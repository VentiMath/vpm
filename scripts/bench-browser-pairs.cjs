"use strict";
// Browser-only complement to bench-process. Build from an archive, then start
// a fresh browser per side so the two implementations never share a JS realm.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const fixture = require("node:module").createRequire(
  path.join(__dirname, "reader-conformance/package.json"),
);
const { chromium } = fixture("playwright-core");
const { buildSync } = fixture("esbuild");
const median = (values) => {
  const a = values.toSorted((x, y) => x - y);
  return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2;
};
const digest = (data) => createHash("sha256").update(data).digest("hex");
async function sample(source, iterations) {
  const executablePath = [
    process.env.CHROME_BIN,
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((f) => f && fs.existsSync(f));
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: source });
    const result = await page.evaluate((n) => {
      const run = window.runCase;
      let last;
      function block() {
        const start = performance.now();
        for (let i = 0; i < n; i++) last = run(i);
        return (1e6 * (performance.now() - start)) / n;
      }
      const stop = performance.now() + 200;
      do {
        block();
      } while (performance.now() < stop);
      const samples = Array.from({ length: 12 }, block);
      return { samples, output: window.readResult(last) };
    }, iterations);
    const { samples, output } = result;
    assert.equal(typeof output, "string");
    assert(output.length > 0 && samples.every((n) => n > 0));
    return {
      chrome: browser.version(),
      ns: median(samples),
      samples,
      outputSha256: digest(output),
    };
  } finally {
    await browser.close();
  }
}

module.exports = async function measure({
  root,
  control,
  workload,
  iterations,
  description,
}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-compare-"));
  const { name } = require(path.join(root, "package.json"));
  try {
    const [pack] = JSON.parse(
      execFileSync("npm", ["pack", "--ignore-scripts", "--json", root], {
        cwd: tmp,
        encoding: "utf8",
      }),
    );
    const dest = path.join(tmp, "node_modules", name);
    fs.mkdirSync(dest, { recursive: true });
    execFileSync(
      "tar",
      ["-xzf", pack.filename, "--strip-components=1", "-C", dest],
      { cwd: tmp },
    );
    const build = (resolveDir, pkg) =>
      buildSync({
        stdin: { contents: workload(pkg), resolveDir },
        platform: "browser",
        bundle: true,
        write: false,
        minify: true,
      }).outputFiles[0].text;
    const source = {
      reference: build(control, name.slice(1)),
      vpm: build(tmp, name),
    };
    const pairs = [];
    let first;
    for (const [a, b] of [
      ["reference", "control"],
      ["vpm", "reference"],
      ["reference", "vpm"],
      ["reference", "vpm"],
      ["vpm", "reference"],
      ["control", "reference"],
    ]) {
      const pair = { order: [a, b] };
      for (const side of pair.order) {
        const result = await sample(
          source[side === "control" ? "reference" : side],
          iterations,
        );
        first ??= result;
        assert.equal(result.chrome, first.chrome);
        assert.equal(result.outputSha256, first.outputSha256);
        pair[side] = result;
      }
      pairs.push(pair);
    }
    const change = (p) => 100 * ((p.vpm ?? p.control).ns / p.reference.ns - 1);
    const spread = Math.max(
      2,
      ...pairs.filter((p) => p.control).map((p) => Math.abs(change(p))),
    );
    const compared = pairs.filter((p) => p.vpm);
    const changes = compared.map(change);
    const summary = {
      referenceNs: median(compared.map((p) => p.reference.ns)),
      vpmNs: median(compared.map((p) => p.vpm.ns)),
      pairedChangePct: median(changes),
      controlSpreadPct: spread,
      evidence: changes.every((c) => c < -spread)
        ? "shorter"
        : changes.every((c) => c > spread)
          ? "longer"
          : "inconclusive",
    };
    const report = {
      recordedAt: new Date().toISOString(),
      name,
      description,
      iterations,
      chrome: first.chrome,
      bundleHashes: {
        reference: digest(source.reference),
        vpm: digest(source.vpm),
      },
      summary,
      pairs,
    };
    if (process.env.OUTPUT)
      fs.writeFileSync(
        process.env.OUTPUT,
        JSON.stringify(report, null, 2) + "\n",
      );
    console.log(summary);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
};
