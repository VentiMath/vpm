"use strict";
const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
function configure(api, kind) {
  const css = kind === "style";
  return api.ResolverFactory.createResolver({
    fileSystem: new api.CachedInputFileSystem(fs, 4000),
    useSyncFileSystemCalls: true,
    modules: ["node_modules"],
    extensions: css ? [".css"] : [".js", ".json", ".node", ".ts"],
    conditionNames: css ? ["style"] : ["node", kind],
    ...(css ? { mainFields: ["style"] } : {}),
  });
}
function project() {
  const root = fs.mkdtempSync(
    path.join(fs.realpathSync(os.tmpdir()), "tailwind-app-"),
  );
  const base = path.join(root, "src/styles");
  const local = ["base", "tokens", "print", "tables", "editor"].map(
    (s) => "./" + s + ".css",
  );
  function write(file, data = "") {
    const name = path.resolve(base, file);
    fs.mkdirSync(path.dirname(name), { recursive: true });
    fs.writeFileSync(
      name,
      typeof data === "string" ? data : JSON.stringify(data),
    );
  }
  for (const item of local) write(item, "@layer base {}");
  write("../plugins/icons.js");
  fs.symlinkSync(
    path.join(__dirname, "styles/node_modules"),
    path.join(root, "node_modules"),
    "dir",
  );
  // A nearby package with private files and conditional subpaths.
  const folder = "../node_modules/palette/";
  write(folder + "package.json", {
    exports: {
      ".": {
        style: "./blue.css",
        import: "./import.js",
        require: "./require.js",
      },
      "./common": { require: "./require.js" },
      "./hidden": null,
      "./styles/*": "./colors/*.css",
    },
  });
  for (const name of [
    "hidden",
    "blue.css",
    "colors/gold.css",
    "import.js",
    "require.js",
  ])
    write(folder + name);
  const run = [
    ...[
      "tailwindcss/preflight.css",
      local[0],
      local[1],
      "tailwindcss/theme.css",
      "tailwindcss/utilities.css",
      ...local.slice(2),
    ].map((q) => ["style", q]),
    ...[
      "@tailwindcss/typography",
      "@tailwindcss/aspect-ratio",
      "../plugins/icons.js",
    ].map((q) => ["import", q]),
  ];
  return {
    base,
    run,
    close: () => fs.rmSync(root, { recursive: true, force: true }),
  };
}
module.exports = { configure, project };
