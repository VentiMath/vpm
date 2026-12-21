"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { createRequire } = require("node:module");
const { execFileSync } = require("node:child_process");

const app = process.env.VPM_STYLES_ROOT;
const installed = process.env.VPM_WARNING_INSTALL;
const consumer = app
  ? createRequire(path.resolve(app, "package.json"))
  : require;
const plugin = process.argv[2];
const side = process.argv[3];
const entry = installed
  ? createRequire(path.resolve(installed, "package.json")).resolve(
      "vutil-deprecate",
    )
  : path.resolve(__dirname, "../../packages/vutil-deprecate/node.cjs");

async function render() {
  const parser = createRequire(consumer.resolve(plugin)).resolve(
    "postcss-selector-parser",
  );
  const id = createRequire(parser).resolve("util-deprecate");
  const control = require(id);
  const deprecate = side === "upstream" ? control : require(entry);
  assert.equal(deprecate, require("node:util").deprecate);
  // Count actual registrations in a disposable worker. No files or callers change.
  const registrations = [];
  require.cache[id].exports = (target, message, ...args) => {
    registrations.push(message);
    return deprecate(target, message, ...args);
  };
  let compiled;
  if (app) {
    const base = path.resolve(app, "src/styles");
    const from = path.join(base, "index.css");
    compiled = await consumer("@tailwindcss/node").compile(
      fs.readFileSync(from, "utf8"),
      {
        base,
        from,
        onDependency() {},
      },
    );
  } else {
    compiled = await consumer("tailwindcss").compile(
      '@plugin "' + plugin + '";\n@tailwind utilities;',
      {
        loadModule: async (id) => ({ module: consumer(id), base: __dirname }),
      },
    );
  }
  const css = compiled.build([
    "prose",
    "prose-sm",
    "dark:prose-invert",
    "not-prose",
    "max-w-none",
  ]);
  assert.match(css, /\.prose-sm/);
  assert.ok(css.includes("prose-invert"));
  assert.ok(registrations.length > 0, "did not exercise the warning helper");
  process.stdout.write(JSON.stringify({ css, registrations }));
}
if (side)
  render().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
else
  for (const target of app
    ? ["@tailwindcss/typography"]
    : ["@tailwindcss/typography", "typography-current"]) {
    const build = (line) =>
      JSON.parse(
        execFileSync(process.execPath, [__filename, target, line], {
          encoding: "utf8",
          maxBuffer: 8 * 1024 * 1024,
          timeout: 60000,
        }),
      );
    const reference = build("upstream"),
      actual = build("vpm");
    assert.deepEqual(actual.registrations, reference.registrations);
    assert.ok(actual.css === reference.css, "generated CSS changed");
    console.log(
      target,
      actual.registrations.length,
      "registrations,",
      Buffer.byteLength(actual.css),
      "identical CSS bytes",
    );
  }
