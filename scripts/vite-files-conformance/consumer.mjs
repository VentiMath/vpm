import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";
import { build, createServer } from "vite";

mkdirSync("src", { recursive: true });
writeFileSync("src/view.ts", 'export default "selected-editor-module"');
writeFileSync("src/view.test.ts", 'export default "unwanted-test-module"');
writeFileSync(
  "src/style.css",
  '.demo{color:red;background:url("./icon.svg?no-inline")}',
);
writeFileSync(
  "src/icon.svg",
  '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>',
);
writeFileSync(
  "main.js",
  'import "./src/style.css"; console.log(import.meta.glob(["./src/*.ts","!**/*.test.ts"], { eager:true }))',
);
const config = { configFile: false, logLevel: "error", base: "/demo/" };
const result = await build({
  ...config,
  build: {
    write: false,
    assetsInlineLimit: 0,
    sourcemap: true,
    rolldownOptions: { input: "main.js" },
    cssMinify: "lightningcss",
  },
});
const code = result.output.find((x) => x.isEntry);
const css = result.output.find((x) => x.fileName.endsWith(".css"));
assert.match(code.code, /selected-editor-module/);
assert.doesNotMatch(code.code, /unwanted-test-module/);
assert.ok(code.map.sources.some((s) => s.endsWith("view.ts")));
assert.match(String(css.source), /\/demo\/assets\/icon-[\w-]+\.svg/);
const dev = await createServer({
  ...config,
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const source = (await dev.transformRequest("/main.js")).code;
  assert.match(source, /view\.ts/);
  assert.doesNotMatch(source, /view\.test\.ts/);
  assert.match(
    (await dev.transformRequest("/src/style.css?direct")).code,
    /\/demo\/src\/icon\.svg/,
  );
} finally {
  await dev.close();
}
