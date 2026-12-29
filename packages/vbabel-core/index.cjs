"use strict";
const fs = require("node:fs");
const path = require("node:path");
const parser = require("vbabel-parser");
const { generate } = require("vbabel-generator");
const types = require("vbabel-types");
const { default: traverse } = require("vbabel-traverse");
const template = require("vbabel-template").createTemplate(parser);
const { options, getEnv, item } = require("./options.cjs");
const { File, Pass } = require("./file.cjs");
const { version } = require("./package.json");
const DEFAULT_EXTENSIONS = Object.freeze([
  ".js",
  ".jsx",
  ".es6",
  ".es",
  ".mjs",
  ".cjs",
]);
function sync(iter) {
  let current = iter.next();
  while (!current.done) {
    if (current.value && typeof current.value.then === "function") {
      Promise.resolve(current.value).catch(() => {});
      throw new Error("An asynchronous Babel hook requires an async transform");
    }
    current = iter.next(current.value);
  }
  return current.value;
}
async function asyncRun(iter) {
  let current = iter.next();
  while (!current.done) {
    let result;
    try {
      result = await current.value;
    } catch (error) {
      current = iter.throw(error);
      continue;
    }
    current = iter.next(result);
  }
  return current.value;
}
function callback(fn) {
  return (...args) => {
    const done = args.pop();
    if (typeof done !== "function")
      throw new TypeError("Provide a callback or use a Sync or Async entry");
    fn(...args).then(
      (value) => done(null, value),
      (err) => done(err),
    );
  };
}
function* resolve(raw) {
  return yield* options(module.exports, raw);
}
function loadOptionsSync(raw) {
  return sync(resolve(raw));
}
function loadOptionsAsync(raw) {
  return asyncRun(resolve(raw));
}
function partial(opts) {
  if (!opts) return null;
  return {
    options: opts,
    hasFilesystemConfig: () => false,
    files: new Set(),
    fileHandling: "transpile",
  };
}
function loadPartialConfigSync(raw) {
  return partial(loadOptionsSync(raw));
}
async function loadPartialConfigAsync(raw) {
  return partial(await loadOptionsAsync(raw));
}
function createConfigItemSync(value, opts = {}) {
  return item(value, path.resolve(opts.dirname ?? "."), opts.type ?? "Plugin");
}
async function createConfigItemAsync(...args) {
  return createConfigItemSync(...args);
}
function* configure(raw) {
  const opts = yield* resolve(raw);
  if (!opts) return null;
  const ext = path.extname(opts.filename || "");
  const sourceType = ext === ".mjs" ? "module" : (opts.sourceType ?? "module");
  const sourceFileName =
    opts.sourceFileName || path.basename(opts.filename || "unknown");
  opts.parserOpts = {
    sourceType,
    sourceFilename: sourceFileName,
    ...opts.parserOpts,
    plugins: [...(opts.parserOpts?.plugins || [])],
  };
  opts.generatorOpts = {
    filename: opts.filename,
    sourceFileName,
    sourceMaps: !!opts.sourceMaps,
    sourceRoot: opts.sourceRoot,
    compact: opts.compact,
    comments: opts.comments,
    shouldPrintComment: opts.shouldPrintComment,
    inputSourceMap: opts.inputSourceMap,
    ...opts.generatorOpts,
  };
  for (const plugin of opts.plugins)
    if (plugin.manipulateOptions)
      yield plugin.manipulateOptions(opts, opts.parserOpts);
  return opts;
}
function checkedOverrides(opts, key, args, base) {
  let result;
  for (const plugin of opts.plugins) {
    if (!plugin[key]) continue;
    const value = plugin[key](...args, base);
    if (value === undefined) continue;
    if (value && typeof value.then === "function")
      throw new TypeError(key + " must be synchronous");
    if (result !== undefined)
      throw new Error("Multiple plugins handled " + key);
    result = value;
  }
  return result ?? base(...args);
}
// The VPM source reader preserves strings in statement order. Split out
// directives for Babel visitors before any plugin prepends declarations.
function prologues(tree) {
  function extract(body) {
    if (!body?.body?.length || body.directives?.length) return;
    let end = 0;
    while (end < body.body.length) {
      const n = body.body[end];
      if (
        n.type !== "ExpressionStatement" ||
        n.expression.type !== "StringLiteral" ||
        n.expression.extra?.parenthesized
      )
        break;
      end++;
    }
    if (end)
      body.directives = body.body
        .splice(0, end)
        .map(({ expression, ...rest }) => ({
          ...rest,
          type: "Directive",
          value: { ...expression, type: "DirectiveLiteral" },
        }));
  }
  extract(tree.program);
  traverse.cheap(tree.program, (n) => {
    if (types.isFunction(n) && n.body?.type === "BlockStatement")
      extract(n.body);
  });
  return tree;
}
function read(code, opts) {
  try {
    return prologues(
      checkedOverrides(
        opts,
        "parserOverride",
        [code, opts.parserOpts],
        parser.parse,
      ),
    );
  } catch (e) {
    if (!e.code || e.code === "BABEL_PARSER_SYNTAX_ERROR")
      e.code = "BABEL_PARSE_ERROR";
    if (opts.filename) e.message = opts.filename + ": " + e.message;
    throw e;
  }
}
function* parseInput(text, raw) {
  const opts = yield* configure(raw);
  return opts ? read(String(text), opts) : null;
}
function parseSync(...args) {
  return sync(parseInput(...args));
}
function parseAsync(...args) {
  return asyncRun(parseInput(...args));
}
function inputTree(ast, opts) {
  if (!ast || !["Program", "File"].includes(ast.type))
    throw new TypeError("Expected a File or Program");
  const tree = opts.cloneInputAst === false ? ast : structuredClone(ast);
  return prologues(
    tree.type === "File" ? tree : { type: "File", program: tree, comments: [] },
  );
}
function* processFile(text, raw, ast, async) {
  const opts = yield* configure(raw);
  if (!opts) return null;
  const source = String(text ?? "");
  const tree = ast === undefined ? read(source, opts) : inputTree(ast, opts);
  const metadata = {};
  if (opts.plugins.length) {
    const file = new File(opts, {
      ast: tree,
      code: source,
      inputMap: opts.inputSourceMap,
    });
    const passes = opts.plugins.map((plugin) => new Pass(file, plugin, async));
    try {
      for (const [i, plugin] of opts.plugins.entries())
        if (plugin.pre) yield plugin.pre.call(passes[i], file);
      const visitor = traverse.visitors.merge(
        opts.plugins.map((p) => p.visitor),
        passes,
        opts.wrapPluginVisitorMethod,
      );
      traverse(tree.program, visitor, file.scope, null, file.path, true);
      for (const [i, plugin] of opts.plugins.entries())
        if (plugin.post) yield plugin.post.call(passes[i], file);
    } catch (e) {
      if (e instanceof Error) {
        e.code ??= "BABEL_TRANSFORM_ERROR";
        if (opts.filename) e.message = opts.filename + ": " + e.message;
      }
      throw e;
    }
    Object.assign(metadata, file.metadata);
  }
  let code = null,
    map = null;
  if (opts.code !== false) {
    const result = checkedOverrides(
      opts,
      "generatorOverride",
      [tree, opts.generatorOpts, source],
      generate,
    );
    code = result.code;
    map = result.map ?? null;
    if (map && (opts.sourceMaps === "inline" || opts.sourceMaps === "both")) {
      code +=
        "\n//# sourceMappingURL=data:application/json;charset=utf-8;base64," +
        Buffer.from(JSON.stringify(map)).toString("base64");
      if (opts.sourceMaps === "inline") map = null;
    }
  }
  return {
    metadata,
    options: opts,
    ast: opts.ast ? tree : null,
    code,
    map,
    sourceType: tree.program.sourceType,
    externalDependencies: opts.externalDependencies,
  };
}
function transformSync(text, raw) {
  return sync(processFile(text, raw, undefined, false));
}
function transformAsync(text, raw) {
  return asyncRun(processFile(text, raw, undefined, true));
}
function transformFromAstSync(ast, text, raw) {
  return sync(processFile(text, raw, ast, false));
}
function transformFromAstAsync(ast, text, raw) {
  return asyncRun(processFile(text, raw, ast, true));
}
function transformFileSync(filename, raw) {
  return transformSync(fs.readFileSync(filename, "utf8"), { ...raw, filename });
}
async function transformFileAsync(filename, raw) {
  return transformAsync(await fs.promises.readFile(filename, "utf8"), {
    ...raw,
    filename,
  });
}
function buildExternalHelpers(names, format = "var") {
  if (format !== "var" && format !== "module")
    throw new TypeError("Choose var or module for external helpers");
  const helpers = require("vbabel-helpers");
  const file = new File({}, { ast: types.file(types.program([])), code: "" });
  const items = (names ?? helpers.list).map((name) => [
    name,
    file.addHelper(name),
  ]);
  const body = file.path.node.body;
  if (format === "module") {
    body.push(
      types.exportNamedDeclaration(
        null,
        items.map(([key, id]) =>
          types.exportSpecifier(id, types.identifier(key)),
        ),
      ),
    );
  } else {
    const target = types.identifier("babelHelpers");
    body.push(
      types.variableDeclaration("var", [
        types.variableDeclarator(
          target,
          types.objectExpression(
            items.map(([key, id]) =>
              types.objectProperty(types.identifier(key), id),
            ),
          ),
        ),
      ]),
    );
    body.push(types.expressionStatement(types.cloneNode(target)));
  }
  return generate(file.ast).code;
}
module.exports = {
  version,
  DEFAULT_EXTENSIONS,
  types,
  traverse,
  template,
  File,
  getEnv,
  generate,
  tokTypes: parser.tokTypes,
  createConfigItemSync,
  createConfigItemAsync,
  createConfigItem: callback(createConfigItemAsync),
  loadOptionsSync,
  loadOptionsAsync,
  loadOptions: callback(loadOptionsAsync),
  loadPartialConfigSync,
  loadPartialConfigAsync,
  loadPartialConfig: callback(loadPartialConfigAsync),
  parseSync,
  parseAsync,
  parse: callback(parseAsync),
  transformSync,
  transformAsync,
  transform: callback(transformAsync),
  transformFileSync,
  transformFileAsync,
  transformFile: callback(transformFileAsync),
  transformFromAstSync,
  transformFromAstAsync,
  transformFromAst: callback(transformFromAstAsync),
  buildExternalHelpers,
};
