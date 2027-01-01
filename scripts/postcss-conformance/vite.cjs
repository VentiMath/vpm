"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  a = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const installed = process.env.VPM_LEAF_INSTALL;
const pkg = installed
  ? path.join(installed, "node_modules/vpostcss")
  : path.resolve(__dirname, "../../packages/vpostcss");
const base = fs.realpathSync(
  fs.mkdtempSync(path.join(os.tmpdir(), "vpm-sheet-")),
);
const project = path.join(base, "project");
function fixture(files) {
  for (const [f, s] of Object.entries(files)) {
    const dst = path.join(project, f);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, s);
  }
}
async function run(label, target) {
  const mods = path.join(base, label, "node_modules"),
    vitePath = path.join(mods, "vite");
  fs.mkdirSync(mods, { recursive: true });
  fs.cpSync(path.join(__dirname, "node_modules/vite"), vitePath, {
    recursive: true,
    filter: (p) => path.basename(p) !== "node_modules",
  });
  for (const dep of [
    "rolldown",
    "lightningcss",
    "tinyglobby",
    "picomatch",
    "fsevents",
  ]) {
    const from = path.join(__dirname, "node_modules", dep);
    if (fs.existsSync(from))
      fs.symlinkSync(from, path.join(mods, dep), "junction");
  }
  fs.symlinkSync(target, path.join(mods, "postcss"), "junction");
  const vite = await import(
    pathToFileURL(path.join(vitePath, "dist/node/index.js")).href
  );
  const api = require(target);
  const proto = api.Processor.prototype,
    original = proto.process;
  const calls = [];
  proto.process = function (...args) {
    const file = path.relative(project, args[1].from);
    calls.push({ file, plugins: this.plugins.map((p) => p.postcssPlugin) });
    return original.apply(this, args);
  };
  try {
    const out = await vite.build({
      root: project,
      configFile: false,
      publicDir: false,
      envFile: false,
      logLevel: "silent",
      build: {
        write: false,
        minify: false,
        cssMinify: false,
        assetsInlineLimit: 0,
        rolldownOptions: { input: path.join(project, "entry.js") },
      },
    });
    const css = out.output.find((f) => f.fileName.endsWith(".css")).source;
    a.match(css, /@layer controls/);
    a.match(css, /@media screen/);
    a.match(css, /assets\/star-[-\w]+\.svg/);
    a.match(css, /assets\/moon-[-\w]+\.svg/);
    a.match(css, /url\(data:/);
    a.equal((css.match(/\.nested/g) || []).length, 1);
    a.ok(!css.includes("@import"));
    // Vite rewrites public URLs relative to its base in development.
    // The application mixes these with data URLs and fragment references.
    const productionCalls = calls.length;
    const server = await vite.createServer({
      root: project,
      base: "/app/",
      configFile: false,
      envFile: false,
      logLevel: "silent",
      css: { devSourcemap: true },
      server: { middlewareMode: true, watch: null, hmr: false },
      optimizeDeps: { noDiscovery: true },
    });
    const development = [];
    try {
      for (const file of ["screen.css", "top.css"]) {
        const result = await server.transformRequest("/" + file + "?direct");
        a.ok(result.code.includes("/app/"), result.code);
        a.ok(result.map?.mappings);
        development.push({ code: result.code, map: result.map });
      }
      a.match(development[0].code, /\/app\/assets\/room\.png/);
      a.match(development[1].code, /\/app\/styles\/star\.svg#c/);
    } finally {
      await server.close();
    }
    a.ok(calls.slice(productionCalls).some(
      (call) => call.file === "screen.css" && call.plugins.includes("vite-url-rewrite"),
    ));
    // Independent stylesheets start concurrently. Keep every invocation
    // and the exact plugin order for each file, including repeated calls.
    calls.sort((left, right) => left.file.localeCompare(right.file));
    a.deepEqual(calls.find((c) => c.file === "top.css")?.plugins, [
      "postcss-import",
      "vite-url-rewrite",
    ]);
    a.deepEqual(calls.find((c) => c.file === "plain.css")?.plugins, [
      "vite-url-rewrite",
    ]);
    return {
      css,
      assets: out.output
        .filter((f) => f.fileName.endsWith(".svg"))
        .map((f) => f.fileName)
        .sort(),
      calls,
      development,
    };
  } finally {
    proto.process = original;
  }
}
async function main() {
  try {
    fixture({
      "public/assets/room.png": "fixture",
      "screen.css":
        '.page{background:var(--surface) url("/assets/room.png"); mask:url(#local)}',
      "entry.js": 'import "./top.css";import "./plain.css";',
      "top.css":
        '@import "./styles/child.css" layer(controls);\n@import "./layer.css" screen;\n.main { background-image: url("./moon.svg"); }',
      "styles/child.css":
        '@import "./nested.css";\n@import "./nested.css";\n.badge { mask: url("./star.svg#c"); }',
      "styles/nested.css":
        ".nested { background: url(data:image/png;base64,YQ==); }",
      "layer.css": ".print { display: grid; }",
      "plain.css": 'a { background: image-set(url("./moon.svg") 2x); }',
      "moon.svg":
        '<svg xmlns="http://www.w3.org/2000/svg"><circle r="4"/></svg>',
      "styles/star.svg":
        '<svg xmlns="http://www.w3.org/2000/svg"><path id="c" d="M0 1L1 0"/></svg>',
    });
    const baseline = await run(
      "site",
      path.join(__dirname, "node_modules/postcss"),
    );
    const result = await run("candidate", pkg);
    a.deepEqual(result, baseline);
    console.log(
      "Vite 8.4.6 matched PostCSS 8.5.35 for nested imports, layer and media, duplicate imports, data URLs, image-set and two emitted SVGs",
      baseline.calls.length,
    );
  } finally {
    fs.rmSync(base, { force: true, recursive: true });
  }
}
module.exports = main;
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
