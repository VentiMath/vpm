"use strict";
const { directory } = require("./caller.cjs");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const { execFileSync } = require("node:child_process");
const { buildSync } = require("esbuild");
const path = require("node:path");
const tokenId = "@csstools/css-tokenizer",
  parseId = "@csstools/css-parser-algorithms";
const calcId = "@csstools/css-calc";
const app = createRequire(path.resolve(__dirname, "css-app/package.json"));
// The color engine imports ESM-only helpers. Leave those edges external
// so that both runtimes execute the same callers and can count actual calls.
function run(mode, baseline, suite) {
  const load = baseline === "app" ? app : require;
  const file = require.resolve("@asamuzakjp/css-color");
  const built = buildSync({
    entryPoints: [load.resolve("@asamuzakjp/css-color")],
    platform: "node",
    format: "cjs",
    write: false,
    bundle: true,
    external:
      suite === "calc" ? [tokenId, parseId, calcId] : [tokenId, parseId],
  });
  let seen = { tokens: 0, values: 0, colors: 0, calculations: 0 };
  const imports = {};
  for (const [id, name, method, key] of [
    [calcId, "vcsstools-css-calc", "calc", "calculations"],
    [tokenId, "vcsstools-css-tokenizer", "tokenize", "tokens"],
    [
      parseId,
      "vcsstools-css-parser-algorithms",
      "parseComponentValue",
      "values",
    ],
  ]) {
    const ref =
      mode === "reference" ||
      (mode === "tokens" && id === parseId) ||
      (id === calcId && mode !== "calc")
        ? load(id)
        : require(directory(name));
    imports[id] = { ...ref };
    for (const fn of id === parseId
      ? [
          method,
          "parseListOfComponentValues",
          "parseCommaSeparatedListOfComponentValues",
        ]
      : [method]) {
      imports[id][fn] = (...args) => {
        seen[key]++;
        return ref[fn](...args);
      };
    }
  }
  const result = { exports: {} };
  new Function("exports", "module", "require", built.outputFiles[0].text)(
    result.exports,
    result,
    (id) => imports[id] ?? require(id),
  );
  const colors = result.exports;
  require(file);
  require.cache[file].exports = {
    ...colors,
    resolve(...args) {
      seen.colors++;
      return colors.resolve(...args);
    },
  };
  const w = new (require("jsdom").JSDOM)("<p></p>").window;
  const el = w.document.querySelector("p"),
    root = w.document.documentElement;
  const rows = [];
  try {
    for (const v of [
      "#124782",
      "rgb(35 40 90 / .8)",
      "hsl(214 46% 36%)",
      "oklch(60% 0.15 253)",
      "color-mix(in srgb, red 35%, blue)",
      "red",
      "rgb(from red r g b / .5)",
      "hsl(from blue h s l)",
      "invalid-color",
      "transparent",
      "rgb(calc(10 + 40) calc(60 / 2) 0)",
      "hsl(calc(90deg + 0.25turn) 50% 60%)",
    ]) {
      root.style.setProperty("--chart-series-test", v);
      const value = w
        .getComputedStyle(root)
        .getPropertyValue("--chart-series-test")
        .trim();
      el.style.cssText = "";
      el.style.color = value;
      el.style.backgroundColor = value;
      const computed = w.getComputedStyle(el);
      rows.push([
        value,
        el.style.color,
        computed.color,
        computed.backgroundColor,
      ]);
    }
    for (const v of [
      "calc(1px + 2px)",
      "calc(1in + 2px)",
      "calc((18px - 2px) / 2)",
      "calc(100dvh - var(--offset))",
      "calc(var(--inset, 0rem) + var(--gap))",
      "clamp(1rem, 1.5vw, 1.5rem)",
      "calc(100% - 2rem)",
      "min(10px, 12px)",
      "clamp(0px, 2vw, 10px)",
    ]) {
      el.style.cssText = "";
      el.style.width = v;
      rows.push([el.style.width, w.getComputedStyle(el).width]);
    }
    assert.ok(seen.colors > 0, JSON.stringify(seen));
    if (mode === "calc") assert.ok(seen.calculations > 0, JSON.stringify(seen));
    assert.ok(seen.tokens > 0, JSON.stringify(seen));
    if (mode === "pair") assert.ok(seen.values > 0, JSON.stringify(seen));
    assert.equal(rows[0][2], "rgb(18, 71, 130)");
    const fromDOM = { ...seen };
    for (const color of [
      "rgb(calc(20 + 50) 0 0)",
      "color-mix(in srgb, #aaa, rgba(50, 20, 0, .2))",
      "hsl(calc(30deg + 12deg) 60% 70%)",
      "rgb(20% 30% 40% / 80%)",
    ]) {
      rows.push([colors.resolve(color), colors.convert.colorToHex(color)]);
    }
    return { rows, fromDOM };
  } finally {
    w.close();
  }
}
if (require.main === module)
  process.stdout.write(
    JSON.stringify(run(process.argv[2], process.argv[3], process.argv[4])),
  );
module.exports = (mode) => {
  for (const baseline of ["app", "current"]) {
    const result = (which) =>
      JSON.parse(
        execFileSync(process.execPath, [__filename, which, baseline, mode], {
          encoding: "utf8",
          timeout: 45000,
        }),
      );
    const expected = result("reference"),
      candidate = result(mode);
    assert.deepEqual(candidate.rows, expected.rows);
    console.log(
      baseline,
      mode,
      "jsdom and CSS color observations",
      candidate.rows.length,
      "calls from jsdom",
      candidate.fromDOM,
    );
  }
};
