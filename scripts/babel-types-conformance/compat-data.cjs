"use strict";
const { createRequire } = require("node:module"),
  path = require("node:path"),
  fs = require("node:fs");
const load = createRequire(
  path.resolve(__dirname, "targets-control/package.json"),
);
// Keep the historical plugin names enumerable in their original order.
// A factory for repeated rows saves bytes without sharing mutable values.
function generate(table) {
  const version = load(
    "./node_modules/@babel/compat-data/package.json",
  ).version;
  const rows = Object.entries(load("@babel/compat-data/" + table));
  const distinct = new Map();
  for (const [, support] of rows) {
    const key = JSON.stringify(support);
    if (!distinct.has(key))
      distinct.set(key, { index: distinct.size, count: 0 });
    distinct.get(key).count++;
  }
  const code = [
    '"use strict";',
    "// Generated from Babel " +
      version +
      " support data. See BABEL-LICENSE.txt.",
  ];
  for (const [json, { index, count }] of distinct)
    if (count > 1) code.push("const row" + index + " = () => (" + json + ");");
  code.push("module.exports = {");
  for (const [plugin, support] of rows) {
    const json = JSON.stringify(support),
      { index, count } = distinct.get(json);
    code.push(
      "  " +
        JSON.stringify(plugin) +
        ": " +
        (count === 1 ? json : "row" + index + "()") +
        ",",
    );
  }
  return code.join("\n") + "\n};\n";
}
if (require.main === module)
  for (const key of ["plugins", "native-modules"])
    fs.writeFileSync(
      path.join(__dirname, "../../packages/vbabel-compat-data", key + ".cjs"),
      generate(key),
    );
module.exports = generate;
