"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const control = require("node:module").createRequire(
  path.join(__dirname, "targets/package.json"),
);
// Bun may expose a JSON module namespace with an enumerable "default"
// after importing Babel. Read the pinned data independent of module order.
const readData = (name) =>
  JSON.parse(
    fs.readFileSync(control.resolve("@babel/compat-data/" + name), "utf8"),
  );
const plugins = readData("plugins");
// Only threshold data is imported. Transform names with identical floors
// share a single row. Keep the source license with the generated table.
function generate() {
  const groups = new Map();
  for (const [plugin, row] of Object.entries(plugins)) {
    const id = JSON.stringify(row, Object.keys(row).sort());
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(plugin);
  }
  const grouped = [...groups].map(([key, names]) => [names, JSON.parse(key)]);
  const modules = readData("native-modules")["es6.module"];
  return {
    "support.json": JSON.stringify({ modules, grouped }) + "\n",
    "BABEL-LICENSE.txt": fs.readFileSync(
      path.join(
        path.dirname(control.resolve("@babel/compat-data/package.json")),
        "LICENSE",
      ),
      "utf8",
    ),
  };
}
if (require.main === module)
  for (const [file, contents] of Object.entries(generate()))
    fs.writeFileSync(
      path.join(
        __dirname,
        "../../packages/vbabel-helper-compilation-targets",
        file,
      ),
      contents,
    );
module.exports = { control, generate, plugins };
