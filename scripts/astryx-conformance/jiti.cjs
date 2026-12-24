"use strict";
const a = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { createRequire } = require("node:module"),
  { pathToFileURL } = require("node:url");
const reference = createRequire(path.join(__dirname, "themes/package.json"))(
  "jiti",
);
const candidate = process.env.VPM_LEAF_INSTALL
  ? createRequire(path.join(process.env.VPM_LEAF_INSTALL, "package.json"))(
      "vjiti",
    )
  : require("../../packages/vjiti");
async function exercise(api) {
  const dir = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), "cli-load-")),
  );
  const write = (name, body) => {
    const file = path.join(dir, name);
    fs.writeFileSync(file, body);
    return file;
  };
  try {
    write("package.json", '{"type":"module"}');
    write("palette.ts", 'export const accent:string="violet"');
    write(
      "named.ts",
      "import {accent} from './palette'; export const theme={name:'sun',tokens:{accent}}",
    );
    write(
      "default.ts",
      "export default {name:'moon',tokens:{width:1}} as const",
    );
    write("theme.mjs", "export default {name:'paper',tokens:{gap:3}}");
    write("config.cjs", "module.exports={name:'grid',tokens:{lines:6}}");
    write("style.json", '{"name":"dark","tokens":{"radius":2}}');
    const plugin = write(
      "icon.js",
      "export default {handler({size}) {return {width:size,height:size}}}",
    );
    const entry = pathToFileURL(path.join(dir, "cli.mjs")).href;
    const j = api.createJiti(entry, { moduleCache: false, jsx: true });
    const results = [];
    for (const name of [
      "named.ts",
      "default.ts",
      "theme.mjs",
      "config.cjs",
      "style.json",
    ]) {
      const item = await j.import(path.join(dir, name), { default: true });
      const theme = item.name
        ? item
        : Object.values(item).find((v) => v?.tokens);
      a.ok(theme.name);
      results.push([theme.name, theme.tokens]);
    }
    const tools = api.createJiti(entry, { moduleCache: false, fsCache: false });
    const loaded = await tools.import(pathToFileURL(plugin).href);
    const fn = (loaded.default ?? loaded).handler;
    for (const size of ["1rem", "17px", "var(--icon-size)"])
      results.push(fn({ size }));
    for (const n of [3, 6, 9]) {
      const file = write("scale.ts", "export default {n:" + n + "} as const");
      const value = await j.import(file, { default: true });
      a.equal(value.n, n);
      results.push(value.n);
    }
    results.push(
      path.basename(j.resolve("./palette")),
      j.resolve("./none", { try: true }),
    );
    return results;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
(async () => {
  const expected = await exercise(reference),
    now = await exercise(candidate);
  a.deepEqual(now, expected);
  console.log(
    now.length + " theme, plugin, edit and resolution observations matched",
  );
})().catch((e) => {
  console.error(e.stack.slice(0, 920));
  process.exitCode = 1;
});
