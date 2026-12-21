"use strict";
const path = require("node:path");
const fs = require("node:fs");
const { createRequire } = require("node:module");

function implementation(line) {
  if (line === "vpm") {
    const install = process.env.VPM_SELECTOR_INSTALL;
    return install
      ? createRequire(path.resolve(install, "package.json"))(
          "vpostcss-selector-parser",
        )
      : require("../../packages/vpostcss-selector-parser");
  }
  return require(line);
}

// Each worker gets one consumer and one parser. The module cache belongs to
// that worker only. Leave both the plugin sources and its selectors untouched.
async function workload(line, plugin = "@tailwindcss/typography", app) {
  const consumer = app
    ? createRequire(path.resolve(app, "package.json"))
    : require;
  const fromPlugin = createRequire(consumer.resolve(plugin));
  const id = fromPlugin.resolve("postcss-selector-parser");
  const parser = implementation(line);
  const selectors = [];
  const restore = [];
  function observe(...args) {
    const proc = parser(...args);
    const read = proc.astSync;
    restore.push(() => {
      proc.astSync = read;
    });
    proc.astSync = (selector, ...opts) => {
      selectors.push(selector);
      return read.call(proc, selector, ...opts);
    };
    return proc;
  }
  require.cache[id] = {
    id,
    filename: id,
    loaded: true,
    exports: Object.assign(observe, parser),
  };
  let sheet;
  if (app) {
    const base = path.resolve(app, "src/styles");
    const from = path.join(base, "index.css");
    sheet = await consumer("@tailwindcss/node").compile(
      fs.readFileSync(from, "utf8"),
      { base, from, onDependency() {} },
    );
  } else {
    sheet = await consumer("tailwindcss").compile(
      '@plugin "' + plugin + '";\n@tailwind utilities;',
      {
        loadModule: async (name) => ({
          module: consumer(name),
          base: __dirname,
        }),
      },
    );
  }
  const candidates = app
    ? new (consumer("@tailwindcss/oxide").Scanner)({
        sources: [
          {
            base: path.resolve(app),
            pattern: "src/**/*.{ts,tsx,css}",
            negated: false,
          },
        ],
      })
        .scan()
        .sort()
    : ["prose", "prose-sm", "dark:prose-invert", "not-prose", "max-w-none"];
  const css = sheet.build(candidates);
  for (const reset of restore) reset();
  if (!selectors.length)
    throw Error("Typography did not call the selected parser");
  return {
    css,
    selectors,
    candidateCount: candidates.length,
    extract: fromPlugin("./utils").commonTrailingPseudos,
    parser,
  };
}
module.exports = { workload, implementation };
