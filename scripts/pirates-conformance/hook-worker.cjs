"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { compileFunction } = require("node:vm");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const local = createRequire(
  path.join(__dirname, "worker-control/package.json"),
);
const [side, mode] = process.argv.slice(2);
const typedJS = mode === "flow" || mode === "preset";
function getRegister() {
  return side === "control"
    ? local("@babel/register")
    : candidate("vbabel-register");
}
async function shift() {
  const file = local.resolve("jscodeshift/src/Worker.js");
  const importer = createRequire(file);
  const worker = { parent: module, exports: {} };
  let register,
    calls = 0;
  let usesFlow = 0;
  function provide(id) {
    if (typedJS && side === "chain" && id === "@babel/preset-flow") {
      usesFlow++;
      if (mode === "preset") return candidate("vbabel-preset-flow");
      return rebind(importer.resolve(id), {
        "@babel/plugin-transform-flow-strip-types": candidate(
          "vbabel-plugin-transform-flow-strip-types",
        ),
      });
    }
    if (
      side === "chain" &&
      (id === "@babel/preset-typescript" ||
        id.startsWith("@babel/plugin-transform-"))
    ) {
      return candidate("v" + id.slice(1).replace("/", "-"));
    }
    if (id !== "@babel/register") return importer(id);
    register = getRegister();
    return (options) => {
      calls++;
      assert.equal(options.babelrc, false);
      assert.equal(options.configFile, false);
      assert.ok(options.extensions.includes(".ts"));
      assert.equal(options.plugins.length, 5);
      register(options);
    };
  }
  compileFunction(
    fs.readFileSync(file, "utf8"),
    ["require", "exports", "module", "__filename", "__dirname"],
    { filename: file },
  )(provide, worker.exports, worker, file, path.dirname(file));
  const reports = [];
  try {
    for (const ext of ["ts", "tsx", "js"]) {
      const tr = path.resolve("change." + ext);
      const source = path.resolve("example.tsx");
      const param = ext === "js" && !typedJS ? "" : ": string";
      const typed =
        side !== "chain" && process.versions.bun && ext === "tsx" ? "" : param;
      fs.writeFileSync(
        tr,
        [
          ...(typedJS && ext === "js"
            ? [
                "// @flow strict",
                "type LabelName = string;",
                "const identity = (name:LabelName): string => (name: string);",
              ]
            : []),
          "class Label { #rename(name" +
            typed +
            ") { return name?.toUpperCase() ?? 'missing' } apply(s" +
            typed +
            ") {return this.#rename(s)} }",
          "module.exports = function change(file, api) {",
          " const j = api.jscodeshift; const tree = j(file.source);",
          " tree.find(j.Identifier, {name:'before'}).forEach(p=>{p.node.name=new Label().apply('after')});",
          " return tree.toSource();",
          "};",
        ].join("\n"),
      );
      fs.writeFileSync(
        source,
        "const before: number = 1;\nconst view = <span>{before}</span>;\n",
      );
      const emitter = worker.exports([tr, "babel"]);
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(Error("worker did not finish")),
          15000,
        );
        emitter.on("message", (record) => {
          if (record.action === "status")
            reports.push(record.status === "ok" ? "ok" : record.msg);
          if (record.action === "free") {
            clearTimeout(timeout);
            resolve();
          }
        });
        emitter.send({ files: [source], options: { parser: "tsx" } });
      });
      const output = fs.readFileSync(source, "utf8");
      assert.deepEqual(reports.at(-1), "ok");
      assert.equal(
        output,
        "const AFTER: number = 1;\nconst view = <span>{AFTER}</span>;\n",
      );
      reports.push(output);
    }
    assert.equal(calls, 3);
    if (typedJS && side === "chain") assert.equal(usesFlow, 1);
    return reports;
  } finally {
    register?.revert();
  }
}
function load(filename) {
  delete require.cache[filename];
  return require(filename);
}
function cached() {
  const register = getRegister();
  let visits = 0;
  const filename = path.resolve("data.js");
  function marker() {
    return {
      visitor: {
        StringLiteral(t) {
          visits++;
          t.node.value += "!";
        },
      },
    };
  }
  try {
    register({
      babelrc: false,
      configFile: false,
      cache: mode !== "off",
      sourceMaps: false,
      plugins: [marker],
    });
    const result = load(filename);
    return { result, visits };
  } finally {
    register.revert();
  }
}
function lifecycle() {
  const register = getRegister();
  const target = path.resolve("example.js"),
    skip = path.resolve("skip.js");
  const options = {
    babelrc: false,
    configFile: false,
    cache: false,
    sourceMaps: true,
    extensions: [".js"],
    ignore: [/skip\.js$/],
  };

  function marker(api, opts) {
    const worker = api.caller((x) => x.name);
    return {
      visitor: {
        StringLiteral(t) {
          if (t.node.value === "run") t.node.value = worker + "/" + opts.flag;
        },
      },
    };
  }
  fs.writeFileSync(target, 'module.exports="run"');
  fs.writeFileSync(skip, 'module.exports="run"');
  const results = [];
  try {
    for (const flag of ["first", "second"]) {
      const plugins = [[marker, { flag }]];
      register({ ...options, plugins });
      if (mode === "mutate") plugins[0][1].flag = "mutated";
      results.push(load(target), load(skip));
    }
    if (mode === "mutate") return results;
    assert.deepEqual(results, [
      "@babel/register/first",
      "run",
      "@babel/register/second",
      "run",
    ]);
    fs.writeFileSync(target, "module.exports = ;");
    assert.throws(() => load(target));
    fs.writeFileSync(target, 'module.exports="run"');
    results.push(load(target));
    register.revert();
    register.revert();
    results.push(load(target));
    assert.deepEqual(results.slice(-2), ["@babel/register/second", "run"]);
    return results;
  } finally {
    register.revert();
  }
}
function trace() {
  const register = getRegister();
  try {
    const file = path.resolve("trace.js");
    fs.writeFileSync(
      file,
      "// title\n\nmodule.exports = function start() {\n  throw new Error('probe');\n};",
    );
    register({
      compact: true,
      configFile: false,
      babelrc: false,
      sourceMaps: true,
    });
    const fn = load(file);
    let error;
    try {
      fn();
    } catch (e) {
      error = e;
    }
    assert.equal(error.message, "probe");
    const frame = error.stack.split("\n")[1];
    assert.ok(frame.includes(file), frame);
    const location = frame.slice(frame.indexOf(file) + file.length);
    if (!process.versions.bun) assert.match(location, /^:4:9\)?$/);
    return location;
  } finally {
    register.revert();
  }
}
async function run() {
  if (mode === "trace") return trace();
  if (mode === "worker" || typedJS) return shift();
  if (mode === "lifecycle" || mode === "mutate") return lifecycle();
  return cached();
}
run()
  .then((value) => process.stdout.write(JSON.stringify(value)))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
