"use strict";
const { createRequire } = require("node:module");
const { join } = require("node:path");
const assert = require("node:assert/strict");
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const plugin = candidate("vbabel-plugin-syntax-flow");
const sources = [
  "const n: number = 4",
  "// @flow\nconst x = choose<T>(v)",
  "choose<T>(v)",
  "type A<T> = {| +x: ?T |};",
  "interface Item { value: string }",
  "import type T from 't'; export opaque type ID=string;",
  "class C<X> { +value:X; }",
  "function first<T>(item: T):T{return (item:T)}",
  "const pass = v => v?.value ?? false",
  "// @flow\nconst n = f?.<T>(v)",
  "enum State { A, B }",
  "declare var ref: string",
  "const text: = 'bad'",
];
for (const dir of ["flow-control", "worker-control"]) {
  const req = createRequire(join(__dirname, dir, "package.json"));
  const core = req("@babel/core");
  const reference = req("@babel/plugin-syntax-flow").default;
  const config = { babelrc: false, configFile: false };
  let checks = 0;
  function parse(fn, src, opts, flags) {
    try {
      return JSON.stringify(
        core.parseSync(src, {
          ...config,
          plugins: [[fn, opts]],
          parserOpts: { plugins: flags },
        }),
      );
    } catch (e) {
      if (!e.reasonCode) throw e;
      return "error:" + e.reasonCode + ":" + e.pos;
    }
  }
  for (const flags of [
    [],
    ["jsx"],
    ["typescript"],
    [["typescript", { dts: false }], "jsx"],
  ]) {
    const list = flags.includes("jsx")
      ? [...sources, "const a: View = <Card data={v}/>"]
      : sources;
    for (const src of list)
      for (const opts of [{}, { all: true }, { all: false }]) {
        const result = parse(plugin.default, src, opts, flags);
        assert.equal(result, parse(reference, src, opts, flags), src);
        checks++;
      }
  }
  const inherit = rebind(
    req.resolve("@babel/plugin-transform-flow-strip-types"),
    { "@babel/plugin-syntax-flow": plugin },
  ).default;
  for (const src of sources.slice(0, 9)) {
    const run = (plug) =>
      core.transformSync(src, { ...config, plugins: [[plug, { all: true }]] })
        .code;
    assert.equal(
      run(inherit),
      run(req("@babel/plugin-transform-flow-strip-types").default),
    );
  }
  for (const all of [true, false]) {
    const get = (f) =>
      core.parseSync("invoke<T>(value)", {
        ...config,
        parserOpts: { plugins: [["flow", { all: !all }]] },
        plugins: [[f, { all }]],
      }).program.body[0].expression.type;
    assert.equal(get(reference), all ? "BinaryExpression" : "CallExpression");
    assert.equal(
      get(plugin.default),
      all ? "CallExpression" : "BinaryExpression",
    );
  }
  console.log(
    req("@babel/plugin-syntax-flow/package.json").version,
    checks,
    "parse comparisons and 9 inherited transforms matched. Both preconfigured all overrides corrected.",
  );
}
