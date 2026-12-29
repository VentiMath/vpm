"use strict";
const assert = require("node:assert/strict");
const { candidate } = require("../native-run-conformance/fixture.cjs");
const { compare, controls } = require("./source-cli.cjs");
const recast = candidate("vrecast"),
  b = recast.types.builders;
const parser = require(controls + "/@babel/parser");
const opts = {
  parser: {
    parse(text) {
      return parser.parse(text, {
        sourceType: "module",
        plugins: ["typescript", "jsx"],
        tokens: true,
      });
    },
  },
};
const print = (node) => recast.print(node).code;
function parse(text) {
  const tree = recast.parse(text, opts);
  assert.equal(print(tree), text);
  return tree;
}
for (const line of ["\n", "\r\n"]) {
  const text = [
    "'use client';",
    "import { a } from 'x'; // keep",
    "// documentation",
    "export const y: number = a();",
    "",
  ].join(line);
  const file = parse(text);
  file.program.body.splice(
    1,
    0,
    b.importDeclaration(
      [b.importSpecifier(b.identifier("z"))],
      b.stringLiteral("widget"),
    ),
  );
  const output = print(file);
  assert.equal(
    output,
    text.replace("// keep", "// keep" + line + 'import { z } from "widget";'),
  );
  parse(output);
}
const alias = parse("import { x } from 'ui'; const val = { x };");
alias.program.body[0].specifiers[0].imported.name = "renamed";
alias.program.body[1].declarations[0].init.properties[0].value.name = "y";
assert.equal(
  print(alias),
  "import { renamed as x } from 'ui'; const val = { x: y };",
);
const src =
  "const Items = ({a}: Props) => <List><Badge title='x' data={a}/></List>;";
for (let i = 0; i < 80; i++) {
  const tree = parse(src);
  recast.visit(tree, {
    visitJSXAttribute(p) {
      if (p.node.name.name === "title")
        p.node.value = b.stringLiteral("a'\" < & " + i);
      return false;
    },
  });
  const printed = recast.print(tree, {
    quote: i % 2 ? "single" : "double",
  }).code;
  const el =
    parse(printed).program.body[0].declarations[0].init.body.children[0];
  assert.equal(el.openingElement.attributes[0].value.value, "a'\" < & " + i);
}
const typed = parse("const hello: string = 'ok';");
typed.program.body[0].declarations[0].id.name = "message";
assert.equal(print(typed), "const message: string = 'ok';");
assert.throws(() => parse("const z = ;"), SyntaxError);
console.log(
  "Recast round trips, directives, comments, typed identifiers, shorthands and JSX escaping passed",
);
if (process.versions.bun) compare("recast");
