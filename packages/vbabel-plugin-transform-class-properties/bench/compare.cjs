"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  control = "../../scripts/babel-members-conformance/";
const vpm = "vbabel-plugin-transform-class-properties",
  upstream = "@babel/plugin-transform-class-properties";
function task(name, text, expected, loose = false) {
  return {
    name,
    make(side) {
      const { typed, stack, upstream: original } = require(
        path.resolve(root, control, "features-host.cjs"),
      );
      const subject = require(
        side === vpm
          ? root
          : path.resolve(root, control, "node_modules", upstream),
      );
      const impl = stack(
        side === vpm
          ? require("vbabel-helper-create-class-features-plugin")
          : original,
        subject.default,
      );
      return () => typed(impl, text, loose).code;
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
        "Parameter properties",
        "class Event { ready=true; data:string[]=[]; constructor(public key:string,private n:number){} read=()=>[this.key,this.n,this.ready,this.data.length] } out.value=new Event('a',3).read()",
        ["a", 3, true, 0],
      ),
      task(
        "Derived field order",
        "class Model{constructor(public n:number){}} class View extends Model { total=this.n*2; constructor(public active:boolean){if(active)super(5);else super(0)}} out.value=new View(true).total",
        10,
      ),
      task(
        "Static and instance fields",
        "class View {static tags=['a','b'];items=new Set(View.tags);enabled=true;read=()=>this.enabled&&this.items.size} out.value=new View().read()",
        2,
        true,
      ),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "index.cjs",
      "../vbabel-helper-plugin-utils/index.cjs",
      ...["index.cjs", "private.cjs", "fields.cjs", "initialize.cjs"].map(
        (f) => "../vbabel-helper-create-class-features-plugin/" + f,
      ),
      ...[
        "annotate-as-pure",
        "member-expression-to-functions",
        "optimise-call-expression",
        "replace-supers",
        "skip-transparent-expression-wrappers",
      ].map((f) => "../vbabel-helper-" + f + "/index.cjs"),
      control + "host.cjs",
      control + "features-host.cjs",
      control + "package-lock.json",
      "../../scripts/babel-plugin-utils-conformance/package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
