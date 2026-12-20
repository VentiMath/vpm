import path from "node:path";
import assert from "node:assert/strict";
const entry = process.argv[2];
let used = false;
const result = await Bun.build({
  entrypoints: [path.join(import.meta.dirname, "auth-client.mjs")],
  format: "iife",
  define: { VPM_DIRECT: JSON.stringify(!!entry) },
  target: "browser",
  plugins: [
    {
      name: "client",
      setup(b) {
        b.onResolve({ filter: /^@firebase\/auth$/ }, () => {
          if (entry) {
            used = true;
            return { path: entry };
          }
        });
        if (entry)
          b.onResolve({ filter: /^vfirebase-auth\/browser$/ }, () => ({
            path: path.join(path.dirname(entry), "browser.mjs"),
          }));
        b.onResolve({ filter: /^vpm-upload$/ }, () => ({
          path: path.resolve(
            import.meta.dirname,
            "../../packages/vfirebase-storage/index.mjs",
          ),
        }));
      },
    },
  ],
});
assert.equal(used, !!entry);
assert.ok(result.success);
process.stdout.write(await result.outputs[0].text());
