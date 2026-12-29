"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const create = require("vtailwindcss-vite");
function fixture(t, cmd = "serve", opt = {}) {
  const root = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "vpm-tw-dev-")),
  );
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const config = {
    command: cmd,
    root,
    build: { cssMinify: true, sourcemap: false },
    css: { devSourcemap: false },
  };
  const watched = new Set();
  const [p] = create(opt);
  p.configResolved(config);
  const apply = (code, id = "main.css", env = "client") =>
    p.transform.call(
      { environment: { name: env }, addWatchFile: (name) => watched.add(name) },
      code,
      path.join(root, id),
    );
  return {
    p,
    apply,
    root,
    watched,
    config,
    write: (name, text) => fs.writeFileSync(path.join(root, name), text),
  };
}
test("pre-transform handles CSS only and skips ordinary styles", async (t) => {
  const { apply, p } = fixture(t);
  assert.equal((await import("vtailwindcss-vite")).default, create);
  assert.equal(p.enforce, "pre");
  for (const id of [
    "style.css?raw",
    "a.css?url&x",
    "index.tsx",
    "sheet.css?worker",
    ".vite/tmp.css",
    "sheet.css?sharedworker",
    "common.css?commonjs-proxy",
  ])
    assert.ok(!(await apply(".x{@apply flex}", id)));
  assert.ok(!(await apply(".card{ display:none }")));
  assert.ok(!(await apply("@layer utilities { .x { color:red; } }")));
  assert.match(
    (await apply(".card{@apply flex}", "card.css?inline")).code,
    /display: flex/,
  );
});
test("each environment has its own incremental utility set", async (t) => {
  const { apply, write } = fixture(t);
  const source = "@tailwind utilities;";
  write("file.html", '<p class="flex">');
  assert.match((await apply(source)).code, /\.flex/);
  write("file.html", '<p class="underline">');
  const b = await apply(source, "main.css", "ssr");
  assert.match(b.code, /\.underline/);
  assert.doesNotMatch(b.code, /\.flex/);
});
test("edits to the same entry serialize, and an unsuccessful import can recover", async (t) => {
  const { apply } = fixture(t);
  const first = apply(".a{@apply flex;}");
  const second = apply(".b{@apply grid;}");
  assert.match((await first).code, /display: flex/);
  assert.match((await second).code, /display: grid/);
  await assert.rejects(apply('@import "./missing.css";'), /missing/);
  assert.match((await apply(".c{@apply block;}")).code, /display: block/);
});
test("source(none) and explicit scanning respect excluded templates", async (t) => {
  const { write, apply, watched } = fixture(t);
  write("one.html", "flex");
  write("two.html", "grid");
  const code = (
    await apply('@tailwind utilities source(none); @source "./one.html";')
  ).code;
  assert.match(code, /\.flex/);
  assert.doesNotMatch(code, /\.grid/);
  assert.ok([...watched].some((x) => x.endsWith("/one.html")));
});
test("reload imported styles after watch notification and preserve dependencies", async (t) => {
  const { p, root, write, apply, watched } = fixture(t);
  const source = '@import "./parts.css";';
  write("parts.css", ".panel{@apply flex;}");
  assert.match((await apply(source)).code, /display: flex/);
  const file = path.join(root, "parts.css");
  assert.ok(watched.has(file.replaceAll("\\", "/")));
  write("parts.css", ".panel{@apply grid;}");
  p.watchChange(file);
  watched.clear();
  assert.match((await apply(source)).code, /display: grid/);
  assert.equal(watched.size, 1);
});
test("build minification is configurable, and maps are requested independently", async (t) => {
  const { config, apply } = fixture(t, "build");
  const source = ".row{@apply flex;}";
  const out = await apply(source);
  assert.match(out.code, /display:flex/);
  assert.equal(out.map, undefined);
  config.build.sourcemap = true;
  const next = await apply(source);
  assert.ok(JSON.parse(next.map).sources.some((s) => s.endsWith("main.css")));
  const noMinify = fixture(t, "build", { optimize: { minify: false } });
  assert.match((await noMinify.apply(source)).code, /display: flex/);
});
