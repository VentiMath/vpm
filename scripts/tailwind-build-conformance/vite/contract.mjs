import assert from "node:assert/strict";
import { scene, adapter, reference, vite } from "./scene.mjs";
const site = scene();
const candidate = await adapter();
let checks = 0;
function same(a, b, label) {
  if (a !== b) {
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    throw Error(
      label +
        " mismatch at " +
        i +
        " " +
        JSON.stringify([a.slice(i, i + 86), b.slice(i, i + 86)]),
    );
  }
  checks++;
}
// Check semantics independently of the reference. A plugin can suppress a
// native utility even if the two compilers produce matching output.
function checkBoard(css) {
  assert.match(css, /--aspect-video:\s*16\s*\/\s*9\b/);
  assert.match(
    css,
    /\.aspect-video\s*\{[^}]*aspect-ratio:\s*var\(--aspect-video\)/,
  );
  assert.match(css, /\.touch-none\s*\{[^}]*touch-action:\s*none/);
}
async function bundle(plugin, opts, minify) {
  const config = site.config(plugin, opts);
  config.build.cssMinify = minify;
  config.build.sourcemap = true;
  const result = await vite.build(config);
  const css = result.output
    .find((item) => item.fileName.endsWith(".css"))
    .source.toString();
  assert.ok(
    css.includes("--ink") &&
      css.includes(".mark") &&
      css.includes(".sm\\:flex") &&
      css.includes("13px"),
  );
  checkBoard(css);
  return css;
}
async function styles(plugin) {
  const config = site.config(plugin);
  config.css = { devSourcemap: true };
  const server = await vite.createServer(config);
  try {
    const out = [];
    for (const id of [
      "/sheet.css?direct",
      "/sheet.css?inline",
      "/sheet.css?raw",
      "/plain.css?direct",
    ]) {
      const t = await server.transformRequest(id);
      assert.ok(t?.code);
      if (id.endsWith("raw")) assert.match(t.code, /@plugin/);
      else if (id.startsWith("/sheet")) assert.match(t.code, /\.text-campus/);
      if (id === "/sheet.css?direct") checkBoard(t.code);
      out.push(t.code);
    }
    return out;
  } finally {
    await server.close();
  }
}
try {
  for (const option of [undefined, false, { minify: false }, true]) {
    for (const minify of [true, false]) {
      same(
        await bundle(candidate, option, minify),
        await bundle(reference, option, minify),
        "build " + JSON.stringify(option) + " cssMinify=" + minify,
      );
    }
  }
  const a = await styles(candidate),
    b = await styles(reference);
  a.forEach((css, i) => same(css, b[i], "development stylesheet " + i));
  console.log(checks, "Vite CSS outputs match (8 builds and 4 dev requests)");
} finally {
  site.close();
}

// Drive actual Vite watcher events through a middleware server without a
// listening network socket. Leave the existing classes in the edited page.
async function updates() {
  const { createServer } = await import("node:http");
  const path = await import("node:path");
  const hmr = createServer();
  const local = scene();
  const config = local.config(candidate);
  config.server.hmr = { server: hmr };
  const server = await vite.createServer(config);
  try {
    const id = "/sheet.css?direct";
    const request = () => server.transformRequest(id);
    const original = await request();
    assert.ok(original.code.includes("13px"));
    checkBoard(original.code);
    const mod = await server.moduleGraph.getModuleByUrl(id);
    for (const [name, body, event, expected] of [
      [
        "page.html",
        '<p class="p-[75px] text-campus mark"></p>',
        "change",
        "75px",
      ],
      ["extra.tsx", '<b className="m-[37px]"/>', "add", "37px"],
      [
        "brand.css",
        "@theme inline {--color-campus: var(--pigment);}",
        "change",
        "--pigment",
      ],
      [
        "icons.mjs",
        'export default function({addUtilities}){addUtilities({".mark":{"height":"117px"}})}',
        "change",
        "117px",
      ],
    ]) {
      local.write(name, body);
      server.watcher.emit(event, path.join(local.root, name));
      for (let i = 0; i < 200 && mod.transformResult; i++)
        await new Promise((resolve) => setTimeout(resolve, 10));
      const refreshed = await request();
      checkBoard(refreshed.code);
      assert.ok(
        refreshed.code.includes(expected),
        "stale stylesheet after " + name,
      );
    }
    console.log(
      "Vite watcher updated an edit, new template, imported theme and local plugin",
    );
  } finally {
    await server.close();
    local.close();
  }
}
await updates();
