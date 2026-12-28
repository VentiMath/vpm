"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  control = "../../scripts/babel-members-conformance/";
const vpm = "vbabel-helper-member-expression-to-functions",
  upstream = "@babel/helper-member-expression-to-functions";
function task(name, text, expected, loose = false) {
  return {
    name,
    make(side) {
      const { compile, plugins } = require(
        path.resolve(root, control, "host.cjs"),
      );
      const helper = require(
        side === vpm
          ? root
          : path.resolve(root, control, "node_modules", upstream),
      );
      const impl = plugins(helper);
      return () => compile(impl, text, loose).code;
    },
    validate(code) {
      const target = {};
      Function("out", code)(target);
      assert.deepEqual(target.value, expected);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      task(
        "Private read and call",
        "class Row {#n=3; #fn=function(){return this.#n}; read(){return this.#fn()} }out.value=new Row().read()",
        3,
      ),
      task(
        "Computed receiver updates",
        "class Row {#n=2; run(get){const n=get().#n++;get().#n+=4;return [n,this.#n]}} const r=new Row();out.value=r.run(()=>r)",
        [2, 7],
      ),
      task(
        "Optional private access",
        "class Row{#value=5;read(v){return v?.#value}}const r=new Row();out.value=[r.read(r),r.read(null)]",
        [5, undefined],
      ),
    ],
    files: [
      "index.cjs",
      "PROVENANCE.json",
      "package.json",
      "bench/compare.cjs",
      "../vbabel-helper-skip-transparent-expression-wrappers/index.cjs",
      control + "host.cjs",
      control + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
