"use strict";
const assert = require("node:assert/strict");
const { harness, compare, controls } = require("./source-cli.cjs");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const inputs = [
  "return <Badge label='test'/>;",
  'export function F(){return <Header title="A"/>}',
  "const a = <Panel visible aria-label='demo'>{children}</Panel>;",
  "const f=()=> <><Shell><List/></Shell><Badge /></>;",
  "type P<T> = {label?: string}; export const f = <T,>(p:P<T>) => <Row label={p.label}/>;",
  "const n: number = 3;",
  "if (cond) {import { a } from 'a';}",
  "const Page = () => <Header.Item/>;",
  "import {Card} from 'ui'; export const A=()=> <Card title='ok'/>;",
  "const val = option?.value ?? 0;",
  "export const bad = <Thing>",
  "class Test { #item; read(){return this.#item}}",
  "import type { Foo } from 'm';",
  "const x=<X/>; const x=3;",
];
async function main() {
  const { default: transform } = await import(
    pathToFileURL(
      join(
        controls,
        "@astryxdesign/cli/src/codemods/transforms/v0.0.13/toolbar-density-to-size.mjs",
      ),
    ).href
  );
  const runner = await import(
    pathToFileURL(join(controls, "@astryxdesign/cli/src/codemods/runner.mjs"))
      .href
  );
  function check(side) {
    return harness(side, (local) => {
      const entry = local("jscodeshift"),
        answers = [];
      for (const parser of ["babel", "tsx", "ts"]) {
        const j = entry.withParser(parser);
        for (const input of inputs) {
          try {
            const root = j(input);
            const counts = [
              "Identifier",
              "JSXAttribute",
              "Literal",
              "ObjectProperty",
              "JSXElement",
              "TSPropertySignature",
              "ImportDeclaration",
            ].map((k) => root.find(j[k]).size());
            counts.push(
              root
                .find(j.Identifier)
                .nodes()
                .map((n) => n.name),
            );
            assert.equal(root.toSource(), input);
            root
              .find(j.JSXIdentifier, { name: "Badge" })
              .forEach((p) => (p.value.name = "Label"));
            answers.push([counts, root.toSource()]);
          } catch (e) {
            if (!e.reasonCode) throw e;
            answers.push([e.reasonCode, e.pos]);
          }
        }
      }
      for (const parser of ["babel", "tsx"]) {
        const j = entry.withParser(parser);
        const source =
          "const tools = <XDSToolbar density='compact' label='Review' />;";
        const code = transform(
          { source, path: "demo.tsx" },
          { jscodeshift: j },
          {},
        );
        assert.match(code, /size=['"]sm['"]/);
        assert.equal(runner.validateOutput(code, source, j).valid, true);
        answers.push(code);
      }
      const j = entry.withParser("tsx");
      const tree = j("import { A } from 'a';\nconst x=<A title='Math'/>;");
      const imports = tree.find(j.ImportDeclaration);
      imports
        .at(-1)
        .insertAfter(
          j.importDeclaration(
            [j.importSpecifier(j.identifier("B"))],
            j.stringLiteral("b"),
          ),
        );
      const printed = tree.toSource({ quote: "single" });
      assert.equal(j(printed).find(j.ImportDeclaration).size(), 2);
      answers.push(
        j(printed)
          .find(j.ImportSpecifier)
          .nodes()
          .map((v) => v.imported.name),
      );
      return answers;
    });
  }
  const baseline = check("upstream"),
    result = check("shift");
  for (let i = 0; i < baseline.length; i++)
    assert.deepEqual(
      result[i],
      baseline[i],
      "case " + i + " " + inputs[i % inputs.length],
    );
  console.log(
    "42 parser, query and edit comparisons, two Astryx transform validations and an import insertion matched",
  );
  if (process.versions.bun) {
    compare("shift");
    if (!process.env.VPM_LEAF_INSTALL) compare("parser");
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
