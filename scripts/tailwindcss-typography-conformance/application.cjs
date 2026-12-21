"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const assert = require("node:assert/strict");

// Build in the disposable install. The application checkout is read only.
module.exports = async function compare(app, dir) {
  const consumer = createRequire(path.resolve(app, "package.json"));
  const { compile } = consumer("@tailwindcss/node");
  const { Scanner } = consumer("@tailwindcss/oxide");
  const candidates = new Scanner({
    sources: [
      {
        base: path.resolve(app),
        pattern: "src/**/*.{ts,tsx,css}",
        negated: false,
      },
    ],
  })
    .scan()
    .sort();
  const base = path.join(dir, "src/styles");
  for (const rel of ["src/styles", "src/@fuse/tailwind/plugins"]) {
    fs.cpSync(path.join(app, rel), path.join(dir, rel), { recursive: true });
  }
  for (const pkg of ["tailwindcss", "@tailwindcss"]) {
    fs.symlinkSync(
      path.resolve(app, "node_modules", pkg),
      path.join(dir, "node_modules", pkg),
      "dir",
    );
  }
  fs.symlinkSync(
    path.join(__dirname, "node_modules/typography-current"),
    path.join(dir, "node_modules/typography-current"),
    "dir",
  );
  const from = path.join(base, "index.css");
  const source = fs.readFileSync(from, "utf8");
  const upstream = "@tailwindcss/typography";
  assert.ok(source.includes('@plugin "' + upstream + '"'));
  const styles = [];
  for (const plugin of [
    upstream,
    "typography-current",
    "vtailwindcss-typography",
  ]) {
    const compiler = await compile(source.replace(upstream, plugin), {
      base,
      from,
      onDependency() {},
    });
    const css = compiler.build(candidates);
    assert.match(css, /\.prose-sm\b/);
    assert.ok(css.includes(".dark\\:prose-invert"));
    console.log(
      plugin,
      candidates.length,
      "candidates,",
      Buffer.byteLength(css),
      "stylesheet bytes",
    );
    styles.push(css);
  }
  await require("./browser.cjs")(styles, true);
};
