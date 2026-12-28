"use strict";
const assert = require("node:assert/strict");
const { join, dirname } = require("node:path");
const {
  candidate,
  callers,
  wrappers,
  annotate,
  reference,
  enums,
} = require("./callers.cjs");
const {
  fromCore,
  transform,
  rebind,
} = require("../babel-syntax-conformance/harness.cjs");
const { parse } = require("@babel/parser"),
  traverse = require("@babel/traverse").default;
const vpm = candidate("vbabel-helper-annotate-as-pure").default,
  ref = require(annotate).default;
const comments = [
  undefined,
  null,
  [],
  ...["CommentBlock", "CommentLine"].flatMap((type) =>
    [
      "#__PURE__",
      "@__PURE__",
      " #__PURE__ ",
      "#__PURE__ other",
      "note @__PURE__",
      "#__NO_SIDE_EFFECTS__",
      "@__pure__",
      "license",
      "",
      "界",
    ].map((value) => [{ type, value }]),
  ),
];
let count = 0;
for (const type of ["CallExpression", "NewExpression"]) {
  for (const leadingComments of comments) {
    for (const prefix of [
      [],
      [{ type: "CommentLine", value: "existing", start: 17 }],
    ]) {
      const run = (mark) => {
        const node = {
          type,
          leadingComments: prefix.length
            ? prefix.concat(leadingComments || [])
            : structuredClone(leadingComments),
        };
        assert.equal(mark(node), undefined);
        const once = node.leadingComments;
        mark({ node });
        assert.equal(node.leadingComments, once);
        return node;
      };
      assert.deepEqual(run(vpm), run(ref));
      count++;
    }
  }
}
function onPath(mark, remove) {
  const ast = parse("/* keep */ run(); other();");
  let detached = false;
  traverse(ast, {
    CallExpression(path) {
      if (path.node.callee.name !== "run") return;
      if (remove) path.remove();
      mark(path);
      detached = Object.hasOwn(path, "leadingComments");
    },
  });
  return { ast, detached };
}
assert.deepEqual(onPath(vpm, false), onPath(ref, false));
const detached = onPath(vpm, true),
  original = onPath(ref, true);
assert.deepEqual(detached.ast, original.ast);
assert.equal(original.detached, true);
assert.equal(detached.detached, false);

let invocations = 0;
const spy = {
  __esModule: true,
  default(node) {
    invocations++;
    return vpm(node);
  },
};
const candidateTransform = callers(require(wrappers), spy);
for (const source of enums) {
  const result = candidateTransform(source);
  assert.deepEqual(result, reference(source));
  assert(result.code);
  if (source.includes("run()") || source.includes("compute()"))
    assert(!result.code.includes("#__PURE__"));
}
assert.equal(invocations, 5);
const enumCalls = invocations;

// Follow the workspace's class-feature caller through its field initializer.
// An unused class can lose its private storage, but effectful initializers stay.
function fields(plugin) {
  const entry = fromCore.resolve("@babel/helper-create-class-features-plugin");
  const files = {};
  for (const id of ["./fields.js", "./strict-mode.js"])
    files[id] = rebind(join(dirname(entry), id), { [annotate]: plugin });
  const helpers = rebind(entry, files);
  return (api) =>
    helpers.createClassFeaturePlugin({
      api,
      feature: helpers.FEATURES.fields,
      loose: false,
      name: "fields-comparison",
    });
}
const classes = [
  "class Store { #value=3; get(){return this.#value} }",
  "class Row { #first; #second; update(x){this.#first=this.#second=x;} }",
  "export class Page { static counter=register(); #label=title(); }",
  "class Counter { count = compute(); }",
];
const control = fields(require(annotate)),
  observed = fields(spy);
for (const code of classes) {
  const out = transform(code, "case.js", [observed]);
  assert.deepEqual(out, transform(code, "case.js", [control]));
  assert(out.code);
  if (code.includes("#"))
    assert.match(out.code, /\/\*#__PURE__\*\/new WeakMap/);
  assert.doesNotMatch(out.code, /\/\*#__PURE__\*\/(register|title|compute)\(/);
}
assert(invocations > enumCalls);
console.log(
  count,
  "comment comparisons, live and detached paths,",
  enums.length,
  "enums,",
  classes.length,
  "class transforms,",
  invocations,
  "helper calls",
);

// Verify the marker at the bundler boundary. Discard the generated call,
// but preserve argument evaluation and an unrelated call, in order.
async function checkBundle() {
  const log = [];
  const source = transform(
    'factory(record("argument")); keep();',
    "fixture.js",
    [
      () => ({
        visitor: {
          CallExpression(path) {
            if (path.node.callee.name === "factory") vpm(path);
          },
        },
      }),
    ],
  ).code;
  const result = await Bun.build({
    entrypoints: ["example.js"],
    format: "iife",
    minify: true,
    target: "browser",
    plugins: [
      {
        name: "fixture",
        setup(build) {
          build.onResolve({ filter: /example\.js$/ }, () => ({
            namespace: "fixture",
            path: "example.js",
          }));
          build.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
            contents: source,
            loader: "js",
          }));
        },
      },
    ],
  });
  assert(result.success);
  require("node:vm").runInNewContext(await result.outputs[0].text(), {
    factory: () => log.push("unexpected"),
    record: (value) => log.push(value),
    keep: () => log.push("kept"),
  });
  assert.deepEqual(log, ["argument", "kept"]);
  console.log("Bun removed the unused call and preserved both side effects.");
}
if (typeof Bun !== "undefined")
  checkBundle().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
