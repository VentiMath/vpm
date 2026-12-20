import path from "node:path";
import assert from "node:assert/strict";
const [outdir, settings] = process.argv.slice(2);
const aliases = JSON.parse(settings),
  used = new Set();
const result = await Bun.build({
  entrypoints: [path.join(import.meta.dirname, "client.mjs")],
  outdir,
  format: "iife",
  target: "browser",
  plugins: [
    {
      name: "packed-client",
      setup(builder) {
        builder.onResolve(
          { filter: /^@firebase\/(util|component|logger|app|app-compat)$/ },
          ({ path }) => {
            const key = path.split("/")[1];
            if (aliases[key]) {
              used.add(key);
              return { path: aliases[key] };
            }
          },
        );
      },
    },
  ],
});
assert.ok(result.success);
for (const name in aliases)
  assert.ok(used.has(name), name + " must resolve to the packed archive");
