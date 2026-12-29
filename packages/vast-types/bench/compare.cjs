"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path"),
  assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  controls = "../../scripts/pirates-conformance/";
const { isolated } = require(resolve(root, controls + "ast-cli.cjs"));
const req = require("node:module").createRequire(
  resolve(root, controls + "ast-control/package.json"),
);
const upstream = "ast-types",
  vpm = "vast-types";
const input =
  "type Entry = { title:string };\nexport const Row = ({title}:Entry) => <Badge density='compact' label={title} />;\n";
function api(side) {
  return side === vpm ? require(root) : req(upstream);
}
const cases = [
  {
    name: "Build a JSX opening tag",
    make(side) {
      const b = api(side).builders;
      return () =>
        b.jsxOpeningElement(
          b.jsxIdentifier("Badge"),
          [b.jsxAttribute(b.jsxIdentifier("size"), b.stringLiteral("sm"))],
          true,
        );
    },
    validate(n) {
      assert.equal(n.attributes[0].value.value, "sm");
      assert.equal(n.name.name, "Badge");
      assert.equal(n.selfClosing, true);
    },
  },
  {
    name: "Visit 24 typed JSX rows",
    make(side) {
      const { visit } = api(side);
      const src =
        "const rows: JSX.Element[] = [" +
        "<Row key={id} label={name} />,".repeat(24) +
        "];";
      const tree = req("@babel/parser").parse(src, {
        plugins: ["typescript", "jsx"],
      });
      let total = 0;
      const methods = {
        visitJSXAttribute(path) {
          if (path.node.name.name === "label") total++;
          this.traverse(path);
        },
      };
      return () => {
        total = 0;
        visit(tree, methods);
        return total;
      };
    },
    validate(n) {
      assert.equal(n, 24);
    },
  },
  {
    name: "Parse, change a prop and print TSX",
    make(side) {
      return isolated(side === vpm ? "vpm" : "upstream", (_, load) => {
        const j = load("jscodeshift").withParser("tsx");
        const run = () => {
          const file = j(input);
          file
            .find(j.JSXAttribute, { name: { name: "density" } })
            .forEach((p) => (p.node.name.name = "size"));
          return file.toSource();
        };
        run();
        return run;
      });
    },
    validate(text) {
      assert.equal(text, input.replace("density", "size"));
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
      "schema.cjs",
      "paths.cjs",
      "package.json",
      "PROVENANCE.json",
      controls + "ast-cli.cjs",
      controls + "ast-control/package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
