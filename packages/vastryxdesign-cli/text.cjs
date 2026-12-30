"use strict";
function blocks(items = []) {
  return items
    .flatMap((b) => {
      if (b.type === "table")
        return [b.headers, ...b.rows].map((cells) => cells.join(" | "));
      if (b.type === "list") return b.items.map((v) => "- " + v);
      if (b.type === "code") return [b.label, b.code];
      return [b.text];
    })
    .filter(Boolean);
}
function detail(row) {
  if (Array.isArray(row)) row = { props: row };
  const lines = [
    row.name,
    row.import || row.importPath,
    row.usage?.description,
  ];
  for (const item of row.props || row.params || [])
    lines.push(
      "  " + item.name + (item.required ? "" : "?") + "  " + (item.type || ""),
      item.description,
    );
  if (row.returns)
    lines.push(
      "Returns",
      typeof row.returns === "string"
        ? row.returns
        : JSON.stringify(row.returns),
    );
  for (const ex of row.examples || []) lines.push(ex.label, ex.code);
  return lines.filter(Boolean).join("\n");
}
const hits = (items) => items.map((x) => x.command + "   " + x.description);
module.exports = function format({ type, data: d }) {
  let lines;
  switch (type) {
    case "component.list":
    case "hook.list":
      lines = Object.entries(d.components).map(
        ([category, rows]) =>
          category + "   " + rows.map((x) => x.name || x).join(", "),
      );
      break;
    case "component.batch":
    case "hook.batch":
      lines = d.results.map((row) => detail(row.result.data));
      break;
    case "component.detail":
    case "component.detail.props":
    case "hook.detail":
      return detail(d);
    case "template.show":
      return d.source;
    case "template.copy":
      lines = [d.outputDir + "/" + d.fileName, ...d.notes];
      break;
    case "upgrade.list":
      lines = d.map((x) => x.version + "  " + x.name + "  " + x.title);
      break;
    case "upgrade.run":
      lines = [
        (d.applied ? "Applied" : "Preview") +
          "  " +
          d.from +
          " → " +
          d.to +
          "  " +
          d.filesChanged +
          " files",
        d.scope,
        ...d.changes.map((x) => x.file + "  " + x.rules.join(", ")),
        ...d.declinedCandidates.map(
          (x) => "Review " + x.file + "#" + x.line + "  " + x.reason,
        ),
      ];
      break;
    case "theme.build":
      lines = [d]
        .flat()
        .flatMap((x) => [
          (x.checked ? "Checked " : "Built ") + x.name,
          ...Object.values(x.outputs),
          ...x.warnings.map((w) => w.message || String(w)),
        ]);
      break;
    case "theme.template":
      return (d.written ? "Created " : "Kept existing ") + d.path;
    case "theme.list":
      lines = d.map((x) => x.slug + (x.default ? " (default)" : ""));
      break;
    case "theme.app":
      return (d.written ? "Created " : "Using ") + d.modulePath;
    case "template.list":
      lines = d.map((x) => "[" + x.type + "] " + x.id + "   " + x.name);
      break;
    case "template.skeleton":
      lines = [d.template, d.description, d.components.join(", "), d.skeleton];
      break;
    case "docs.list":
      lines = d.map((x) => x.topic + "   " + x.description);
      break;
    case "docs.node":
    case "docs.detail":
      lines = [d.title, d.summary || d.description, ...blocks(d.content)];
      for (const s of d.sections || [])
        lines.push("\n" + s.title, ...blocks(s.content));
      for (const s of d.slots || [])
        lines.push(
          s.title,
          ...s.children.map(
            (x) => "vastryxdesign-cli docs " + x.route + "   " + x.title,
          ),
        );
      break;
    case "search":
      lines = d.matchCount ? hits(d.results) : ["No matches"];
      break;
    case "build.help":
      lines = d.steps;
      break;
    case "build.kit":
      lines = [
        d.start ? "Start with " + d.start.command : "No exact starting point",
      ];
      for (const [key, label] of [
        ["pages", "Pages"],
        ["blocks", "Blocks"],
        ["domain", "Components"],
      ]) {
        if (d[key].length) lines.push("\n" + label, ...hits(d[key]));
      }
      lines.push("\nReference", ...d.foundation);
      break;
    case "doctor.report":
      lines = [
        "Core   " + (d.declared || "missing"),
        "Theme   " + (d.theme || "unset"),
        ...d.warnings,
        ...d.imports.map((i) => i.file + "#" + i.line + "   " + i.command),
      ];
      break;
    default:
      throw Error("No text presentation for " + type);
  }
  return lines.filter(Boolean).join("\n");
};
