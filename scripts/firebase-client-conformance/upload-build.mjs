import path from "node:path";
import assert from "node:assert/strict";
const entry = process.argv[2];
let used = false;
const result = await Bun.build({
  entrypoints: [path.join(import.meta.dirname, "upload-client.mjs")],
  format: "iife",
  target: "browser",
  plugins: [
    {
      name: "storage",
      setup(b) {
        b.onResolve({ filter: /^@firebase\/storage$/ }, () => {
          if (entry) {
            used = true;
            return { path: entry };
          }
        });
      },
    },
  ],
});
assert.equal(used, !!entry);
assert.ok(result.success);
process.stdout.write(await result.outputs[0].text());
