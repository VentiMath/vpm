"use strict";
const { fixture, entry } = require("./fixture.cjs");
const fs = require("node:fs"),
  path = require("node:path"),
  a = require("node:assert/strict"),
  { createRequire } = require("node:module");
const roots = [path.join(__dirname, "application"), __dirname];
function host(root, names = []) {
  const t = names.length
    ? fixture(root, [])
    : {
        modules: path.join(root, "node_modules"),
        load: createRequire(path.join(root, "package.json")),
        close() {},
      };
  try {
    const dir = path.join(t.modules, "sass-embedded"),
      inside = createRequire(path.join(dir, "package.json"));
    for (const [name, replacement, sub] of names) {
      const file = entry(replacement),
        target = path.join(t.modules, name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.symlinkSync(path.dirname(file), target, "dir");
      a.equal(fs.realpathSync(inside.resolve(name)), fs.realpathSync(file));
      a.equal(
        fs.realpathSync(inside.resolve(name + "/" + sub)),
        fs.realpathSync(path.join(path.dirname(file), sub + ".cjs")),
      );
    }
    t.api = inside;
    t.part = (name) => inside("./dist/lib/src/" + name + ".js");
    t.schema = () => t.part("vendor/embedded_sass_pb");
    return t;
  } catch (e) {
    t.close();
    throw e;
  }
}
const protobuf = ["@bufbuild/protobuf", "vbufbuild-protobuf", "codegenv2"];
async function compile(t) {
  const sass = t.load("sass-embedded");
  const source =
    "$size: twice(1.75px); .editor { width: $size; & > strong { color: #2583bb } }";
  const options = {
    sourceMap: true,
    sourceMapIncludeSources: true,
    functions: {
      "twice($size)": ([n]) => new sass.SassNumber(n.value * 2, "px"),
    },
  };
  const view = (r) => [r.css, r.sourceMap];
  const sync = view(sass.compileString(source, options));
  a.match(sync[0], /3.5px/);
  const compiler = await sass.initAsyncCompiler();
  try {
    const job = async (i) =>
      view(
        await compiler.compileStringAsync(source.replace("1.75", String(i)), {
          ...options,
          functions: {
            "twice($size)": async (args) =>
              options.functions["twice($size)"](args),
          },
        }),
      );
    const concurrent = await Promise.all([job(1.75), job(2), job(3), job(4)]);
    a.deepEqual(sync, concurrent[0]);
    await a.rejects(
      compiler.compileStringAsync(".broken { color: "),
      /expected|Expected/,
    );
    const recovery = await job(1.75);
    a.deepEqual(sync, recovery);
    return concurrent;
  } finally {
    await compiler.dispose();
  }
}
module.exports = { roots, host, compile, protobuf };
