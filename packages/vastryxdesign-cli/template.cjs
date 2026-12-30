"use strict";
const path = require("node:path");
const {
  project,
  checkPath,
  exists,
  read,
  plan,
  commit,
  error,
} = require("./files.cjs");
const { parse } = require("vbabel-parser");
function imports(source) {
  const { program } = parse(source, {
    sourceType: "module",
    plugins: ["typescript", "jsx"],
  });
  const names = new Set();
  for (const node of program.body) {
    if (node.type !== "ImportDeclaration") continue;
    const spec = node.source.value;
    if (spec.startsWith("."))
      error("ERR_TEMPLATE", "Template requires a companion file");
    names.add(
      spec
        .split("/")
        .slice(0, spec.startsWith("@") ? 2 : 1)
        .join("/"),
    );
  }
  return names;
}
function write(recipe, target, options) {
  const cwd = path.resolve(options.cwd || process.cwd()),
    root = project(cwd);
  if (!target.trim()) error("ERR_PATH", "A template destination is required");
  const dest = checkPath(root, path.resolve(cwd, target), true);
  const stat = exists(dest);
  const ext = path.extname(dest);
  const isDir = stat ? stat.isDirectory() : !ext;
  if (!isDir && ext !== ".tsx")
    error("ERR_PATH", "Expected a directory or a .tsx file");
  const file = isDir
    ? path.join(
        dest,
        recipe.type === "page" ? "page.tsx" : recipe.template + ".tsx",
      )
    : dest;
  const entry = plan(root, file, recipe.source, options.overwrite === true);
  const manifest = JSON.parse(read(root, "package.json"));
  const deps = { ...manifest.devDependencies, ...manifest.dependencies };
  const missingPackages = [...imports(recipe.source)].filter(
    (k) => !Object.hasOwn(deps, k),
  );
  const notes = missingPackages.length
    ? [
        "Check missing dependencies before using this template: " +
          missingPackages.join(", "),
      ]
    : [];
  if (!recipe.isReady)
    notes.push("The upstream catalog marks this template as a preview.");
  commit(root, [entry]);
  return {
    template: recipe.template,
    outputDir: path.dirname(entry.file),
    fileName: path.basename(file),
    filesCopied: 1,
    demoMediaReplaced: recipe.demoMediaReplaced,
    demoContentReplaced: recipe.demoContentReplaced,
    notes,
    missingPackages,
    components: recipe.components,
    isReady: recipe.isReady,
  };
}
module.exports = { write, imports };
