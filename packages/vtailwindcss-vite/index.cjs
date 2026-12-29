"use strict";
const path = require("node:path");
const { Scanner } = require("@tailwindcss/oxide");
const {
  compile,
  Features,
  normalizePath,
  optimize,
  toSourceMap,
} = require("vtailwindcss-node");

function entry(id) {
  if (id.startsWith("\0") || id.includes("/.vite/")) return;
  const [filename, query] = id.split("?", 2);
  if (!filename.endsWith(".css")) return;
  if (
    query &&
    /(?:^|&)(?:url|raw|worker|sharedworker|commonjs-proxy)(?:[=&]|$)/.test(
      query,
    )
  )
    return;
  return filename;
}
function sources(root, compiler) {
  const options = [...compiler.sources];
  if (compiler.root !== "none") {
    const main = compiler.root || { base: root, pattern: "**/*" };
    options.unshift({ ...main, negated: false });
  }
  return options;
}
async function setup(config, file, source) {
  const dependencies = new Set();
  const compiler = await compile(source, {
    from: file,
    base: path.dirname(file),
    shouldRewriteUrls: true,
    onDependency: (filename) => dependencies.add(normalizePath(filename)),
  });
  if (!compiler.features) return;
  const scanner =
    compiler.features & Features.Utilities
      ? new Scanner({ sources: sources(config.root, compiler) })
      : null;
  return { file, source, dependencies, compiler, scanner };
}
function render(state, context, config, options) {
  const { compiler, scanner, dependencies, file } = state;
  for (const imported of dependencies) context.addWatchFile(imported);
  const candidates = scanner ? scanner.scan() : [];
  if (scanner) {
    state.count = candidates.length;
    for (const item of scanner.files) {
      const name = normalizePath(item);
      if (name !== file && !dependencies.has(name)) context.addWatchFile(name);
    }
    for (const { base, pattern } of scanner.globs)
      context.addWatchFile(normalizePath(path.join(base, pattern)));
  }
  const build = config.command === "build";
  const code = compiler.build(candidates);
  const maps = build ? config.build.sourcemap : config.css.devSourcemap;
  const map = maps ? toSourceMap(compiler.buildSourceMap()).raw : undefined;
  if (build && options.optimize !== false) {
    const minify = options.optimize?.minify ?? config.build.cssMinify !== false;
    return optimize(code, { file, map, minify });
  }
  return { code, map };
}
function tailwindcss(options = {}) {
  let config;
  // Keep changes to separate stylesheets independent. For a single entry,
  // serialize build() calls because the compiler grows its utility set.
  const entries = new Map();
  function invalidate(filename) {
    const changed = normalizePath(filename);
    for (const store of entries.values()) {
      if (store.state?.dependencies.has(changed) || store.file === changed)
        store.state = undefined;
    }
  }
  return [
    {
      name: "vtailwindcss-vite",
      enforce: "pre",
      configResolved(resolved) {
        entries.clear();
        config = resolved;
      },
      watchChange: invalidate,
      hotUpdate({ file, modules }) {
        const changed = normalizePath(file);
        const affected = new Set(modules);
        for (const store of entries.values()) {
          const state = store.state;
          if (!state || store.environment !== this.environment.name) continue;
          const imported = state.dependencies.has(changed);
          if (imported) store.state = undefined;
          // A newly created template may not yet have a module graph edge.
          if (
            !imported &&
            (!state.scanner || state.scanner.scan().length === state.count)
          )
            continue;
          const mod = this.environment.moduleGraph.getModuleById(store.id);
          if (mod) affected.add(mod);
        }
        if (affected.size !== modules.length) return [...affected];
      },
      transform(source, id) {
        const file = entry(id);
        if (!file) return;
        const key = (this.environment?.name ?? "client") + "\0" + id;
        // Leave ordinary app and third-party CSS to Vite.
        if (!source.includes("@")) {
          entries.delete(key);
          return;
        }
        let store = entries.get(key);
        if (!store) {
          store = { file, id, environment: this.environment?.name ?? "client" };
          entries.set(key, store);
        }
        const build = async () => {
          if (!store.state || store.state.source !== source)
            store.state = await setup(config, file, source);
          if (!store.state) return;
          return render(store.state, this, config, options);
        };
        const result = store.pending ? store.pending.then(build) : build();
        const clear = () => {
          if (store.pending === pending) store.pending = undefined;
        };
        const pending = result.then(clear, clear);
        store.pending = pending;
        return result;
      },
      closeBundle() {
        entries.clear();
      },
    },
  ];
}
module.exports = tailwindcss;
