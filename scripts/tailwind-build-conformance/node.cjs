"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const reference = require("@tailwindcss/node");
const base = path.join(__dirname, "example"),
  from = path.join(base, "main.css");
const input = fs.readFileSync(from, "utf8");
const options = { base, from, onDependency() {}, shouldRewriteUrls: true };
const candidates = [
  "flex",
  "text-hint",
  "glyph-[13px]",
  "dark:grid",
  "aspect-w-16",
  "aspect-h-9",
  "prose",
  "p-4",
];
function same(actual, expected, task) {
  if (actual === expected) return;
  let n = 0;
  while (n < actual?.length && actual[n] === expected?.[n]) n++;
  throw Error(
    task +
      " differs at " +
      n +
      " " +
      JSON.stringify([actual?.slice(n, n + 80), expected?.slice(n, n + 80)]),
  );
}
async function run(candidate) {
  const apis = [reference, candidate];
  let batches = 0,
    attempts = 0;
  for (const source of [
    input,
    '@import "tailwindcss";',
    "@theme {--color-hint: blue;} @tailwind utilities;",
    ".skip { color: red }",
  ]) {
    const deps = [[], []];
    const [x, y] = await Promise.all(
      apis.map((api, i) =>
        api.compile(source, {
          ...options,
          onDependency: (d) => deps[i].push(d),
        }),
      ),
    );
    assert.deepEqual(deps[1].sort(), deps[0].sort());
    for (const prop of ["features", "sources", "root"])
      assert.deepEqual(y[prop], x[prop]);
    for (const tokens of [candidates, ["underline", "grid", "p-[14px]"], []]) {
      const a = x.build(tokens),
        b = y.build(tokens);
      same(b, a, "compiled CSS");
      if (source === input)
        for (const t of [
          ".text-hint",
          ".glyph-",
          ".dark\\:grid",
          ".aspect-w-16",
          ".prose",
          "inline-flex",
        ])
          assert.ok(b.includes(t), t);
      const old = reference.toSourceMap(x.buildSourceMap()),
        next = candidate.toSourceMap(y.buildSourceMap());
      same(next.raw, old.raw, "compiler map");
      same(next.inline, old.inline, "inline map");
      same(
        next.comment("local.css.map"),
        old.comment("local.css.map"),
        "map comment",
      );
      batches++;
      for (const map of [undefined, old.raw])
        for (const minify of [true, false]) {
          const opts = { file: "style.css", map, minify };
          const control = reference.optimize(a, opts);
          const result = candidate.optimize(b, opts);
          same(result.code, control.code, "optimized CSS");
          same(result.map, control.map, "optimized map");
          attempts++;
        }
    }
  }
  for (let i = 0; i < 48; i++) {
    const code =
      "@media not (hover){.var-" +
      i +
      " { margin-inline-start: " +
      i +
      "px; color:var(--x); &:is(.x, .y){user-select:none} }}";
    const map = JSON.stringify({
      version: 3,
      sources: ["entry.css"],
      sourcesContent: [code],
      names: [],
      mappings: "AAAA",
    });
    const opts = { minify: !!(i % 2), map, file: "sheet.css" };
    assert.deepEqual(
      candidate.optimize(code, opts),
      reference.optimize(code, opts),
    );
    attempts++;
  }
  console.log(
    batches,
    "incremental builds and maps,",
    attempts,
    "optimizations match Tailwind 4.3.5",
  );
}
if (require.main === module)
  run(
    require(
      process.env.VPM_INSTALL
        ? path.join(process.env.VPM_INSTALL, "node_modules/vtailwindcss-node")
        : path.resolve(__dirname, "../../packages/vtailwindcss-node"),
    ),
  ).catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
module.exports = { base, from, reference, input, options, candidates, run };
