"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path"),
  assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  controls = "../../scripts/babel-types-conformance/";
const req = require("node:module").createRequire(
  resolve(root, controls, "package.json"),
);
const { isolated } = req("./isolated.cjs");
const upstream = "@babel/types",
  vpm = "vbabel-types";
const code =
  "export function View({label}:Props){const [n,set]=useState(0);return <button onClick={()=>set(n+1)}>{label}{n}</button>}";
const syntax = () =>
  req("@babel/parser").parse(code, {
    sourceType: "module",
    plugins: ["typescript", "jsx"],
  });
function load(side) {
  return side === vpm ? require(root) : req(upstream);
}
function register(t) {
  return t.expressionStatement(
    t.callExpression(t.identifier("$RefreshReg$"), [
      t.identifier("_c"),
      t.stringLiteral("View"),
    ]),
  );
}
const cases = [
  {
    name: "Build one Fast Refresh registration",
    make(side) {
      const t = load(side);
      return () => register(t);
    },
    validate(out) {
      assert.deepEqual(out, register(req(upstream)));
    },
  },
  {
    name: "Walk and count TSX identifiers",
    make(side) {
      const t = load(side),
        ast = syntax();
      let n = 0;
      const check = (node) => {
        if (t.isIdentifier(node)) n++;
      };
      return () => {
        n = 0;
        t.traverseFast(ast, check);
        return n;
      };
    },
    validate(n) {
      let count = 0;
      req(upstream).traverseFast(syntax(), (node) => {
        if (node.type === "Identifier") count++;
      });
      assert.equal(n, count);
    },
  },
  {
    name: "Clone a TSX component tree",
    make(side) {
      const t = load(side),
        ast = syntax();
      return () => t.cloneNode(ast);
    },
    validate(out) {
      assert.deepEqual(out, req(upstream).cloneNode(syntax()));
    },
  },
  {
    name: "Transform a TSX component with Babel and React Refresh",
    make(side) {
      return isolated(side === vpm ? { types: vpm } : {}, (local) => {
        const b = local("@babel/core"),
          opts = {
            configFile: false,
            babelrc: false,
            envName: "development",
            filename: "demo.tsx",
            parserOpts: { plugins: ["typescript", "jsx"] },
            plugins: [local("react-refresh/babel")],
          };
        const run = () => b.transformSync(code, opts).code;
        assert.equal(run(), req("@babel/core").transformSync(code, opts).code);
        return run;
      });
    },
    validate(out) {
      assert.ok(out.includes("$RefreshReg$(") && out.includes("$RefreshSig$("));
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "bench/compare.cjs",
      "index.cjs",
      "operations.cjs",
      "schema.json",
      "package.json",
      "PROVENANCE.json",
      "../vbabel-helper-validator-identifier/index.cjs",
      "../vbabel-helper-string-parser/index.cjs",
      controls + "isolated.cjs",
      controls + "package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
