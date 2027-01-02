import path from "node:path";
import assert from "node:assert/strict";
const entry = process.argv[2];
// Keep the control on its original app registry during migration checks.
const app = entry && process.env.VAPP_BROWSER;
let usedApp = false;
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
        if (app) {
          b.onResolve({ filter: /^@firebase\/app$/ }, () => {
            usedApp = true;
            return { path: app };
          });
        }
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
          path: (entry && process.env.VSTORAGE_BROWSER) || path.resolve(
            import.meta.dirname,
            "../../packages/vfirebase-storage/index.mjs",
          ),
        }));
      },
    },
  ],
});
assert.equal(used, !!entry);
assert.equal(usedApp, !!app);
assert.ok(result.success);
process.stdout.write(await result.outputs[0].text());
