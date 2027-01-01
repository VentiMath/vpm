"use strict";
const fs = require("node:fs/promises");
const path = require("node:path");
const { createRequire } = require("node:module");
const { pathToFileURL } = require("node:url");
const compiler = require("tailwindcss");
const { Features: css, transform } = require("lightningcss");
const { MagicString } = require("vmagic-string");
const { SourceMapGenerator } = require("vsource-map-js");
const remap = require("vremapping");

function normalizePath(filename) {
  return filename.replaceAll("\\", "/");
}

// Resolve from the importing file, including nested @imports. Node's default
// resolver picks the JS entry for the bare tailwindcss package.
async function resolveFile(id, base, custom, style) {
  const resolved = await custom?.(id, base);
  if (resolved) return path.resolve(base, resolved);
  const local = createRequire(path.resolve(base, "_tailwind.cjs"));
  if (style && id === "tailwindcss")
    return local.resolve("tailwindcss/index.css");
  if (style && id.startsWith(".") && !path.extname(id)) {
    try {
      return local.resolve(id + ".css");
    } catch (e) {
      if (e.code !== "MODULE_NOT_FOUND") throw e;
    }
  }
  return local.resolve(id);
}
async function loadModule(id, base, onDependency, customJsResolver) {
  const file = await resolveFile(id, base, customJsResolver, false);
  const url = pathToFileURL(file);
  if (!path.isAbsolute(file)) throw new Error("Expected a plugin file: " + id);
  // Keep a stable ESM identity during unchanged builds. A local plugin edit
  // starts a new module without flushing the process-wide module cache.
  if (!normalizePath(file).includes("/node_modules/")) {
    onDependency(file);
    const info = await fs.stat(file, { bigint: true });
    url.searchParams.set("source", info.mtimeNs + "-" + info.size);
  }
  const loaded = await import(url.href);
  return {
    base: path.dirname(file),
    path: file,
    module: loaded.default ?? loaded,
  };
}
async function compile(
  input,
  {
    base,
    from,
    polyfills,
    onDependency,
    customCssResolver,
    customJsResolver,
    shouldRewriteUrls = false,
  },
) {
  return compiler.compile(input, {
    base,
    from,
    polyfills,
    loadModule: (id, parent) =>
      loadModule(id, parent, onDependency, customJsResolver),
    async loadStylesheet(id, parent) {
      const file = await resolveFile(id, parent, customCssResolver, true);
      onDependency(file);
      const content = await fs.readFile(file, "utf8");
      const folder = path.dirname(file);
      if (
        shouldRewriteUrls &&
        folder !== base &&
        /\burl\(\s*["']?(?![/'"]|[a-z]+:|#|var\()[^\s]/i.test(content)
      )
        throw new Error(
          "Nested asset URLs require a CSS asset resolver: " + file,
        );
      return { path: file, base: folder, content };
    },
  });
}
function encodeMap(decoded) {
  const out = new SourceMapGenerator();
  for (const {
    generatedPosition: generated,
    originalPosition: original,
    name,
  } of decoded.mappings) {
    const source = original?.source.url;
    if (source != null) out.addMapping({ generated, original, source, name });
    else out.addMapping({ generated });
  }
  for (const { url, content } of decoded.sources)
    if (url != null && content != null) out.setSourceContent(url, content);
  return out.toString();
}
function toSourceMap(input) {
  const raw = typeof input === "string" ? input : encodeMap(input);
  const comment = (url) => "/*# sourceMappingURL=" + url + " */\n";
  return {
    raw,
    comment,
    get inline() {
      return comment(
        "data:application/json;base64," + Buffer.from(raw).toString("base64"),
      );
    },
  };
}
// Lightning CSS needs a second pass to lower syntax exposed while flattening
// nested selectors. Feed its first map into that pass, then trace any literal
// media-query edits through the result.
const release = (major, minor = 0) => major * 65536 + minor * 256;
const targets = {
  safari: release(16, 4),
  ios_saf: release(16, 4),
  chrome: release(111),
  firefox: release(128),
};
function optimize(input, { minify = false, file = "input.css", map } = {}) {
  const options = {
    filename: file,
    minify,
    targets,
    sourceMap: map !== undefined,
    drafts: { customMedia: true },
    nonStandard: { deepSelectorCombinator: true },
    include: css.Nesting | css.MediaQueries,
    exclude: css.DirSelector | css.LogicalProperties | css.LightDark,
    errorRecovery: true,
  };
  let code = Buffer.from(input);
  for (let pass = 0; pass < 2; pass++) {
    const result = transform({ ...options, code, inputSourceMap: map });
    code = result.code;
    map = result.map?.toString();
  }
  // The app builds without maps. Only track edit positions when an
  // input map exists and a negated media query needs rewriting.
  const text = code.toString();
  const prefix = "@media not (";
  const expanded = "@media not all and (";
  if (map === undefined) return { code: text.replaceAll(prefix, expanded), map };
  if (!text.includes(prefix)) return { code: text, map };
  const sheet = new MagicString(text).replaceAll(prefix, expanded);
  const edits = sheet.generateMap({ hires: "boundary", source: "original" });
  map = remap([edits, JSON.parse(map)], () => null).toString();
  return { code: sheet.toString(), map };
}
exports.Features = compiler.Features;
exports.Polyfills = compiler.Polyfills;
exports.normalizePath = normalizePath;
exports.compile = compile;
exports.loadModule = loadModule;
exports.optimize = optimize;
exports.toSourceMap = toSourceMap;
