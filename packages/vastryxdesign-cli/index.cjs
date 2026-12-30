"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { brotliDecompressSync } = require("node:zlib");
const { version } = require("./package.json");
const core = "@astryxdesign/core";
const library = "@astryxdesign/cli";
const cache = new Map();
function load(section) {
  if (!cache.has(section)) {
    const raw = fs.readFileSync(path.join(__dirname, section + ".br"));
    cache.set(section, JSON.parse(brotliDecompressSync(raw)));
  }
  return cache.get(section);
}
const response = (type, data, origin) => ({
  apiVersion: 1,
  type,
  ...(origin && { package: origin }),
  data,
  meta: {
    answeredBy: {
      "vastryxdesign-cli": version,
      core: version,
      copy: "catalog",
    },
  },
});
function fail(message) {
  throw new RangeError(message);
}
function exact(table, key, kind) {
  if (Object.hasOwn(table, key)) return table[key];
  fail(
    "Unknown " +
      kind +
      " " +
      JSON.stringify(key) +
      ". Run vastryxdesign-cli search with a related term.",
  );
}
function details(domain, names, options) {
  const list = domain === "component" ? "components" : "hooks";
  if (!names.length)
    return response(
      domain + ".list",
      load("catalog")[list],
      domain === "hook" ? core : undefined,
    );
  if (names.length > 100) fail("Select at most 100 names");
  const source = load(list);
  const results = names.map((selector) => {
    const row = source.find((item) => item.name === selector);
    if (!row) fail("Unknown " + domain + " " + JSON.stringify(selector));
    const data = options.props ? row.props || [] : row;
    return {
      selector,
      status: "found",
      result: {
        type: domain + (options.props ? ".detail.props" : ".detail"),
        package: core,
        data,
      },
    };
  });
  if (results.length === 1) {
    const { type, data } = results[0].result;
    return response(type, data, core);
  }
  return response(domain + ".batch", { count: names.length, results });
}
function tokens(text) {
  return (
    text
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) || []
  );
}
const ignored = new Set([
  "a",
  "an",
  "for",
  "in",
  "with",
  "and",
  "to",
  "the",
  "of",
]);
let index;
function search(query) {
  const words = [...new Set(tokens(query).filter((w) => !ignored.has(w)))];
  if (!words.length || words.length > 40 || query.length > 512)
    fail("Search needs 1–40 keywords and at most 512 characters");
  if (!index) {
    const db = load("catalog");
    index = [];
    function add(domain, command, rows) {
      for (const item of rows) {
        const name = item.id || item.name,
          description = item.description || "";
        const main = new Set(tokens(name + " " + item.name));
        const extra = new Set(
          tokens(
            [
              item.group,
              item.category,
              ...(item.keywords || []),
              ...(item.componentsUsed || []),
            ].join(" "),
          ),
        );
        index.push({
          row: {
            domain,
            name,
            package: domain === "docs" ? library : core,
            description,
            command: "vastryxdesign-cli " + command + " " + name,
          },
          main,
          extra,
          body: new Set(tokens(description)),
        });
      }
    }
    add("component", "component", db.summary);
    add("hook", "hook", db.hookSummary);
    add("docs", "docs", db.routes);
    for (const kind of ["page", "block"])
      add(
        kind,
        "template",
        db.templates.filter((t) => t.type === kind),
      );
  }
  const found = [];
  for (const { row, main, extra, body } of index) {
    let score = row.name.toLowerCase() === query.toLowerCase() ? 1000 : 0,
      matched = 0;
    for (const word of words) {
      const weight = main.has(word)
        ? 16
        : extra.has(word)
          ? 8
          : body.has(word)
            ? 3
            : 0;
      if (weight) matched++;
      score += weight;
    }
    if (score) found.push({ ...row, score: score + matched * 30 });
  }
  return found.sort(
    (a, b) =>
      b.score - a.score || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
  );
}
function kit(query) {
  if (!query)
    return response("build.help", {
      playbook: true,
      steps: [
        "Start with vastryxdesign-cli build followed by the purpose of the screen.",
        "Inspect a page or block with vastryxdesign-cli template <name> --skeleton.",
        "Check props with vastryxdesign-cli component <Name> and spacing with vastryxdesign-cli docs tokens.",
      ],
    });
  const matches = search(query);
  const group = (type, n) =>
    matches.filter((r) => r.domain === type).slice(0, n);
  const pages = group("page", 3),
    blocks = group("block", 5),
    domain = group("component", 8);
  const start = pages[0] || blocks[0] || domain[0] || matches[0] || null;
  return response("build.kit", {
    query,
    hasResults: !!start,
    matchCount: matches.length,
    start,
    pages,
    blocks,
    domain,
    foundation: [
      "vastryxdesign-cli docs tokens",
      "vastryxdesign-cli docs color",
    ],
  });
}
// Project checks consume files explicitly selected by the developer. They
// neither execute the project nor resolve modules from the project directory.
function doctor(files, root) {
  const { z } = require("vzod");
  const manifest = z
    .object({
      astryx: z.object({ theme: z.string().optional() }).optional(),
      dependencies: z.record(z.string(), z.string()).optional(),
      devDependencies: z.record(z.string(), z.string()).optional(),
    })
    .parse(
      JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")),
    );
  const deps = { ...manifest.devDependencies, ...manifest.dependencies };
  const theme = manifest.astryx?.theme,
    declared = deps[core] || null,
    warnings = [];
  if (!declared) warnings.push("No Astryx core dependency declared");
  else if (![version, "^" + version, "~" + version].includes(declared))
    warnings.push(
      "Check the project's core version against the " + version + " catalog",
    );
  if (theme?.startsWith("@") && !Object.hasOwn(deps, theme))
    warnings.push("Theme package not declared: " + theme);
  const imports = [];
  if (files.length) {
    const { parse } = require("vbabel-parser");
    const names = load("catalog").imports;
    for (const file of files) {
      const program = parse(fs.readFileSync(path.resolve(root, file), "utf8"), {
        plugins: ["jsx", "typescript"],
        sourceType: "module",
      }).program;
      for (const node of program.body) {
        if (node.type !== "ImportDeclaration" || node.importKind === "type")
          continue;
        const from = node.source.value;
        if (from !== core && !from.startsWith(core + "/")) continue;
        for (const spec of node.specifiers) {
          if (spec.importKind === "type" || !spec.imported) continue;
          const name = spec.imported.name || spec.imported.value;
          if (!Object.hasOwn(names, name)) continue;
          const expected = names[name];
          imports.push({
            file,
            from,
            name,
            local: spec.local.name,
            line: spec.loc.start.line,
            command: "vastryxdesign-cli component " + name,
          });
          if (!expected.includes(from))
            warnings.push(
              file +
                " uses " +
                from +
                " for " +
                name +
                ". Check " +
                expected[0],
            );
        }
      }
    }
  }
  return response("doctor.report", {
    version,
    declared,
    theme: theme || null,
    imports,
    warnings,
  });
}
function lookup(command, args = [], options = {}) {
  switch (command) {
    case "component":
    case "hook":
      return details(command, args, options);
    case "docs": {
      if (!args.length) return response("docs.list", load("catalog").docs);
      const { type, data } = exact(load("topics"), args[0], "topic");
      if (args.length > 2) fail("Use docs <topic> [section]");
      if (args.length === 2) {
        const section = data.sections?.find((s) => s.id === args[1]);
        if (!section) return fail("Unknown docs section " + args[1]);
        return response(type, { ...data, sections: [section] }, library);
      }
      return response(type, data, library);
    }
    case "template": {
      if (args.length > 1)
        fail("Templates are read-only. No files were written.");
      const list = load("catalog").templates;
      const rows = options.type
        ? list.filter((x) => x.type === options.type)
        : list;
      if (!args.length) return response("template.list", rows);
      if (!rows.some((x) => x.id === args[0]))
        fail("Unknown template " + JSON.stringify(args[0]));
      return response(
        "template.skeleton",
        exact(load("layouts"), args[0], "template"),
        core,
      );
    }
    case "search": {
      const query = args.join(" "),
        all = search(query),
        limit = Number(options.limit ?? 15);
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100)
        fail("Use a limit from 1 to 100");
      return response("search", {
        query,
        matchCount: all.length,
        results: all.slice(0, limit),
      });
    }
    case "build":
      return kit(args.join(" ").trim());
    case "theme":
      if (args.length)
        fail("query is read-only. Use execute for theme generation.");
      return lookup("docs", ["theme"]);
    case "doctor":
      return doctor(args, options.cwd || process.cwd());
    default:
      fail("Unknown command " + command);
  }
}
// Callers can edit an answer without changing subsequent reads.
function query(command, args, options) {
  return structuredClone(lookup(command, args, options));
}
// Keep the lookup API side-effect free. Only execute can request project writes.
function execute(command, args = [], options = {}) {
  if (options.list && args.length) fail("--list takes no names");
  if (command === "upgrade") {
    if (args.length) fail("upgrade takes named options only");
    const data = require("./upgrade.cjs").upgrade(options);
    return response(options.list ? "upgrade.list" : "upgrade.run", data, core);
  }
  if (command === "template") {
    if (
      args.length > 2 ||
      (options.skeleton && args.length !== 1) ||
      (options.overwrite && args.length !== 2)
    )
      fail("Use template <name> [destination] or template <name> --skeleton");
    if (!args.length || options.skeleton) return query(command, args, options);
    lookup(command, [args[0]], options);
    const recipe = exact(load("recipes"), args[0], "template");
    if (args.length === 1)
      return response("template.show", structuredClone(recipe), core);
    return response(
      "template.copy",
      structuredClone(
        require("./template.cjs").write(recipe, args[1], options),
      ),
      core,
    );
  }
  if (command === "theme" && args.length) {
    const [type, data] = require("./theme.cjs").run(args, options);
    return response(type, data, core);
  }
  return query(command, args, options);
}
module.exports = { query, execute, version };
