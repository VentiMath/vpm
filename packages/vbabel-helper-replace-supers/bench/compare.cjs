"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  control = "../../scripts/babel-members-conformance/";
const vpm = "vbabel-helper-replace-supers",
  upstream = "@babel/helper-replace-supers";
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
      const impl = plugins(null, helper);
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
        "Static method call",
        "class Base{static f(a){return this.x+a}}class C extends Base{static x=6;static value=super.f(1)}out.value=C.value",
        7,
      ),
      task(
        "Private method reads",
        "class Base{get n(){return 2}}class C extends Base{#run(){return super.n+super.n} run(){return this.#run()}}out.value=new C().run()",
        4,
      ),
      task(
        "Loose optional call",
        "class Base{static f(){return this.n}}class C extends Base{static n=11;static value=super.f?.()} out.value=C.value",
        11,
        true,
      ),
    ],
    files: [
      "index.cjs",
      "PROVENANCE.json",
      "package.json",
      "bench/compare.cjs",
      "../vbabel-helper-skip-transparent-expression-wrappers/index.cjs",
      "../vbabel-helper-member-expression-to-functions/index.cjs",
      "../vbabel-helper-optimise-call-expression/index.cjs",
      control + "host.cjs",
      control + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
