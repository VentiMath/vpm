import path from "node:path";
import assert from "node:assert/strict";

const [outdir, entry] = process.argv.slice(2);
let hits = 0;
const result = await Bun.build({
  entrypoints: [path.join(import.meta.dirname, "client.mjs")],
  outdir,
  target: "browser",
  format: "iife",
  plugins: entry
    ? [
        {
          name: "logger",
          setup(builder) {
            builder.onResolve({ filter: /^@firebase\/logger$/ }, () => {
              hits++;
              return { path: entry };
            });
          },
        },
      ]
    : [],
});
assert.equal(result.success, true);
if (entry) assert.ok(hits > 0, "Firebase must resolve the packed logger");
