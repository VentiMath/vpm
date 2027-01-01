"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const api = require("vtailwindcss-node");
function scene(t) {
  const base = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "vpm-styles-")),
  );
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const seen = [];
  return {
    base,
    from: path.join(base, "index.css"),
    seen,
    onDependency: (x) => seen.push(x),
  };
}
test("module identity and paths", async () => {
  const esm = await import("vtailwindcss-node");
  assert.equal(esm.compile, api.compile);
  assert.equal(esm.optimize, api.optimize);
  assert.equal(esm.normalizePath("a\\b\\c"), "a/b/c");
});
test("nested CSS resolves at its owner and tracks all imports", async (t) => {
  const o = scene(t);
  fs.mkdirSync(o.base + "/sub");
  fs.writeFileSync(o.base + "/sub/theme.css", '@import "./vars.css";');
  fs.writeFileSync(
    o.base + "/sub/vars.css",
    "@theme { --color-campus: #abcdef; }",
  );
  const compiler = await api.compile(
    '@import "./sub/theme.css"; @tailwind utilities;',
    o,
  );
  assert.deepEqual(
    o.seen.map((p) => path.relative(o.base, p)),
    [path.join("sub", "theme.css"), path.join("sub", "vars.css")],
  );
  assert.ok(compiler.features & api.Features.Utilities);
  assert.match(compiler.build(["text-campus"]), /\.text-campus/);
  assert.match(compiler.build(["flex"]), /\.flex/);
  await assert.rejects(
    api.compile('@import "./missing.css";', o),
    /missing.css/,
  );
});
test("resolvers can redirect imports and fall through", async (t) => {
  const o = scene(t);
  fs.writeFileSync(o.base + "/lib.css", ".from-resolver { display: block; }");
  const out = await api.compile('@import "virtual"; @import "./lib.css";', {
    ...o,
    customCssResolver: async (id, base) =>
      id === "virtual" ? base + "/lib.css" : false,
  });
  assert.match(out.build([]), /\.from-resolver/);
  assert.equal(o.seen.length, 2);
});
test("reloading a local plugin observes a changed module", async (t) => {
  const o = scene(t),
    file = o.base + "/icon.mjs";
  o.customJsResolver = async () => file;
  for (const width of [8, 128]) {
    fs.writeFileSync(
      file,
      'export default ({addUtilities})=>addUtilities({".icon":{width:"' +
        width +
        'px"}})',
    );
    const c = await api.compile('@plugin "virtual"; @tailwind utilities;', o);
    assert.ok(c.build(["icon"]).includes("width: " + width + "px"));
  }
  assert.deepEqual(o.seen, [file, file]);
});
test("source maps retain original locations, content, and unicode", async (t) => {
  const o = scene(t),
    source = ".π { @apply flex; }";
  const c = await api.compile(source, o);
  c.build([]);
  const value = api.toSourceMap(c.buildSourceMap()),
    map = JSON.parse(value.raw);
  assert.deepEqual(map.sourcesContent, [source]);
  assert.ok(map.mappings.length);
  assert.equal(
    Buffer.from(
      value.inline.split("base64,")[1].split(" ")[0],
      "base64",
    ).toString(),
    value.raw,
  );
  assert.equal(value.comment("x.map"), "/*# sourceMappingURL=x.map */\n");
});
test("optimization rewrites negated media and traces through the input map", () => {
  const map = JSON.stringify({
    version: 3,
    sources: ["start.css"],
    names: [],
    mappings: "AAAA",
  });
  const out = api.optimize("@media not (color) { .a { color: red; } }", {
    minify: true,
    map,
  });
  assert.match(out.code, /@media not all and \(color\)/);
  assert.deepEqual(JSON.parse(out.map).sources, ["start.css"]);
  assert.equal(api.optimize(".x {}").map, undefined);
});
test("asset paths that require rebasing cannot silently change meaning", async (t) => {
  const o = scene(t);
  fs.mkdirSync(o.base + "/nested");
  fs.writeFileSync(
    o.base + "/nested/a.css",
    '.logo { background: url("./a.png"); }',
  );
  await assert.rejects(
    api.compile('@import "./nested/a.css";', { ...o, shouldRewriteUrls: true }),
    /CSS asset resolver/,
  );
});

test("local icon plugin, layered imports and mapped media stay together", async (t) => {
  const o = scene(t);
  const icon = path.join(o.base, "size.mjs");
  fs.writeFileSync(icon,
    'export default ({addUtilities})=>addUtilities({".icon-size-6":{width:"24px","& svg":{height:"24px"}}})',
  );
  const layer = path.join(o.base, "base.css");
  fs.writeFileSync(layer, "@media not (hover) { .pad { @apply flex; } }");
  const sheet = await api.compile(
    '@layer base, utilities; @import "./base.css" layer(base); @plugin "./size.mjs"; @tailwind utilities;',
    { ...o, shouldRewriteUrls: true },
  );
  const styles = sheet.build(["icon-size-6"]);
  assert.deepEqual(o.seen.sort(), [icon, layer].sort());
  const result = api.optimize(styles, {
    minify: true, file: o.from, map: api.toSourceMap(sheet.buildSourceMap()).raw,
  });
  assert.match(result.code, /\.icon-size-6[^}]*width:24px/);
  assert.match(result.code, /svg[^}]*height:24px/);
  assert.match(result.code, /\.pad[^}]*display:flex/);
  const withoutMap = api.optimize(styles, { minify: true, file: o.from });
  assert.deepEqual(withoutMap, { code: result.code, map: undefined });
  const map = JSON.parse(result.map);
  assert.ok(map.sources.some((file) => file.endsWith("base.css")));
  assert.ok(map.sourcesContent.includes(fs.readFileSync(layer, "utf8")));
});
