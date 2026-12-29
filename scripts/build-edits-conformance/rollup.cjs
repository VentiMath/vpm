"use strict";
const path = require("node:path"),
  fs = require("node:fs"),
  { createRequire } = require("node:module");
const file = path.join(
  __dirname,
  "node_modules/@rollup/pluginutils/dist/cjs/index.js",
);
const read = createRequire(file);
const compile = new Function(
  "module",
  "exports",
  "require",
  fs.readFileSync(file, "utf8"),
);
// Execute the pinned consumer without editing its files or touching a shared module cache.
function rollup(walker) {
  const mod = { exports: {} };
  compile(mod, mod.exports, (name) =>
    name === "estree-walker" ? walker : read(name),
  );
  return mod.exports;
}
function id(name) {
  return { type: "Identifier", name };
}
function declare(pattern, kind = "const") {
  return {
    type: "VariableDeclaration",
    kind,
    declarations: [
      { type: "VariableDeclarator", id: pattern, init: id("input") },
    ],
  };
}
function tree(count = 6) {
  const body = [];
  for (let i = 0; i < count; i++) {
    body.push(
      declare({
        type: "ObjectPattern",
        properties: [
          {
            type: "Property",
            key: id("icon"),
            value: {
              type: "AssignmentPattern",
              left: id("icon" + i),
              right: { type: "Literal", value: 0 },
            },
          },
          { type: "RestElement", argument: id("rest" + i) },
        ],
      }),
    );
    body.push({
      type: "BlockStatement",
      body: [
        declare(
          {
            type: "ArrayPattern",
            elements: [
              id("local" + i),
              null,
              { type: "RestElement", argument: id("tail" + i) },
            ],
          },
          "let",
        ),
        declare(id("lift" + i), "var"),
      ],
    });
  }
  return { type: "Program", sourceType: "module", body };
}
module.exports = { rollup, tree, previous: read("estree-walker") };
module.exports.current = () => import("estree-walker");
