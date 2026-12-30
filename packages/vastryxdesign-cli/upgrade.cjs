"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { parse } = require("vbabel-parser");
const {
  project,
  checkPath,
  read,
  commit,
  exists,
  error,
  blocked,
} = require("./files.cjs");
const { version: target } = require("./package.json");
const rules = [
  [
    "0.1.7",
    "migrate-table-tableprops-to-direct-props",
    "Lift literal table attributes onto Table",
  ],
  [
    "0.1.8",
    "rename-avatar-size-scale",
    "Move Avatar to the compact size names",
  ],
  [
    "0.7.0",
    "migrate-deprecated-theme-surface",
    "Update radio and checkbox indicator selectors",
  ],
  [
    "0.7.0",
    "migrate-field-input-styling",
    "Move TextInput and TextArea styles onto the control",
  ],
].map(([version, name, title]) => ({
  version,
  name,
  title,
  package: "@astryxdesign/core",
  optional: false,
}));
const [table, avatar, selectors, field] = rules;
const sizes = new Map(
  Object.entries({ xsmall: "sm", small: "md", medium: "lg", large: "xl" }),
);
const styles = new Map(
  Object.entries({
    className: "controlClassName",
    style: "controlStyle",
    xstyle: "controlXstyle",
  }),
);
function version(text) {
  if (
    typeof text !== "string" ||
    !/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/.test(text)
  )
    error("ERR_VERSION", "Supply a stable version such as --from 0.1.2");
  const [major, minor, patch] = text.split(".").map(Number);
  return (
    BigInt(major) * 1000000000000n + BigInt(minor) * 1000000n + BigInt(patch)
  );
}
function active(opts) {
  if (!opts.from && !opts.list)
    error("ERR_VERSION", "Specify --from before running a migration");
  const skip = [opts.skipCodemod ?? []].flat();
  const from = opts.from ? version(opts.from) : 0n;
  if (!opts.list && from < version("0.1.2"))
    error("ERR_VERSION", "This migration set starts at 0.1.2");
  if (from > version(target))
    error("ERR_VERSION", "Downgrades are unsupported");
  for (const name of [
    ...skip,
    ...(opts.codemod === undefined ? [] : [opts.codemod]),
  ]) {
    if (!rules.some((r) => r.name === name))
      error("ERR_UNKNOWN_CODEMOD", "Unknown migration " + name);
  }
  return new Set(
    rules.filter(
      (r) =>
        version(r.version) > from &&
        (!opts.codemod || opts.codemod === r.name) &&
        !skip.includes(r.name),
    ),
  );
}
function css(text) {
  // Skip comments, strings, attribute selectors and url() values. Only change
  // class tokens in selector preludes, never declaration values or URLs.
  const pattern =
    /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\\[\s\S]|url\((?:\\[\s\S]|[^)\\])*\)|[{};[\]]|\.astryx-(?:radio-dot|radio|checkbox)(?![\w\\\u0080-\uFFFF-])/gi;
  const rename = new Map([
    [".astryx-radio", ".astryx-radio-indicator"],
    [".astryx-radio-dot", ".astryx-radio-indicator-dot"],
    [".astryx-checkbox", ".astryx-checkbox-indicator"],
  ]);
  let brackets = 0,
    pending = [],
    edits = [];
  for (const m of text.matchAll(pattern)) {
    const word = m[0];
    if (word === "[") brackets++;
    else if (word === "]") brackets--;
    else if (!brackets) {
      if (rename.has(word))
        pending.push({
          start: m.index,
          end: m.index + word.length,
          value: rename.get(word),
          rule: selectors,
        });
      else if (word === "{" || word === "}" || word === ";") {
        if (word === "{") edits.push(...pending);
        pending = [];
      }
    }
  }
  return edits;
}
function bound(n, add) {
  if (!n) return;
  switch (n.type) {
    case "Identifier":
      add(n.name);
      break;
    case "RestElement":
      bound(n.argument, add);
      break;
    case "AssignmentPattern":
      bound(n.left, add);
      break;
    case "ArrayPattern":
      for (const e of n.elements) bound(e, add);
      break;
    case "ObjectPattern":
      for (const p of n.properties)
        bound(p.type === "RestElement" ? p : p.value, add);
      break;
    case "VariableDeclaration":
      for (const item of n.declarations) bound(item.id, add);
      break;
    case "FunctionDeclaration":
    case "ClassDeclaration":
      bound(n.id, add);
      break;
  }
}
function localBindings(node, names) {
  let result = names;
  const hide = (k) => {
    if (result.has(k)) {
      if (result === names) result = new Map(names);
      result.delete(k);
    }
  };
  if (node.type === "BlockStatement")
    for (const child of node.body) bound(child, hide);
  if (node.type === "CatchClause") bound(node.param, hide);
  if (node.type.startsWith("For")) bound(node.init || node.left, hide);
  if (node.params) {
    bound(node.id, hide);
    for (const p of node.params) bound(p, hide);
  }
  return result;
}
function tableAttributes(attr, names, text) {
  const obj = attr.value?.expression;
  if (obj?.type !== "ObjectExpression" || !obj.properties.length) return null;
  const attrs = [];
  for (const p of obj.properties) {
    const name = p.key?.name ?? p.key?.value;
    if (
      p.type !== "ObjectProperty" ||
      p.computed ||
      typeof name !== "string" ||
      !/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(name) ||
      names.has(name) ||
      ["key", "ref", "children", "__proto__", "tableProps"].includes(name)
    )
      return null;
    names.add(name);
    attrs.push(name + "={" + text.slice(p.value.start, p.value.end) + "}");
  }
  return attrs.join(" ");
}
function jsx(text, enabled, warn) {
  const program = parse(text, {
    plugins: ["typescript", "jsx"],
    sourceType: "module",
  });
  const imports = new Map(),
    edits = [];
  for (const n of program.program.body) {
    if (
      n.type !== "ImportDeclaration" ||
      n.importKind === "type" ||
      !/^@astryxdesign\/core(?:\/[^/]+)?$/.test(n.source.value)
    )
      continue;
    for (const spec of n.specifiers) {
      const name = spec.imported?.name;
      if (
        spec.importKind === "type" ||
        !["Table", "Avatar", "TextInput", "TextArea"].includes(name)
      )
        continue;
      imports.set(spec.local.name, name);
    }
  }
  function opening(node, component) {
    const names = new Set(node.attributes.map((a) => a.name?.name));
    for (const a of node.attributes) {
      const key = a.name?.name;
      if (!key) continue;
      if (enabled.has(avatar) && component === "Avatar" && key === "size") {
        const literal = a.value?.expression ?? a.value;
        if (literal?.type === "StringLiteral" && sizes.has(literal.value))
          edits.push({
            start: literal.start + 1,
            end: literal.end - 1,
            value: sizes.get(literal.value),
            rule: avatar,
          });
      }
      if (
        enabled.has(field) &&
        ["TextInput", "TextArea"].includes(component) &&
        styles.has(key)
      ) {
        const next = styles.get(key);
        if (names.has(next))
          warn(a, "Existing " + next + " conflicts with " + key);
        else
          edits.push({
            start: a.name.start,
            end: a.name.end,
            value: next,
            rule: field,
          });
      }
      if (enabled.has(table) && component === "Table" && key === "tableProps") {
        const value = tableAttributes(a, names, text);
        if (
          !value ||
          program.comments.some((c) => c.start >= a.start && c.end <= a.end) ||
          node.attributes.some((x) => x.type === "JSXSpreadAttribute")
        )
          warn(
            a,
            "Review tableProps with dynamic, duplicate, commented or conflicting attributes",
          );
        else edits.push({ start: a.start, end: a.end, value, rule: table });
      }
    }
  }
  function visit(n, bindings) {
    if (!n?.type || !bindings.size) return;
    const scope = localBindings(n, bindings);
    if (n.type === "JSXOpeningElement" && scope.has(n.name.name))
      opening(n, scope.get(n.name.name));
    for (const child of Object.values(n)) {
      if (Array.isArray(child)) for (const c of child) visit(c, scope);
      else if (child?.type) visit(child, scope);
    }
  }
  visit(program.program, imports);
  return edits;
}
function scan(root, dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.isSymbolicLink() ||
      entry.name.startsWith(".") ||
      blocked.has(entry.name) ||
      ["dist", "build", "coverage"].includes(entry.name)
    )
      continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) scan(root, file, out);
    else if (
      entry.isFile() &&
      /\.(?:css|[cm]?[jt]sx?)$/.test(file) &&
      !/\.d\.ts$/.test(file)
    )
      out.push(path.relative(root, file));
  }
}
function upgrade(opts) {
  if (opts.apply !== undefined && typeof opts.apply !== "boolean")
    error("ERR_ARGUMENT", "apply must be boolean");
  const enabled = active(opts);
  if (opts.list) {
    if (opts.apply) error("ERR_ARGUMENT", "--list cannot apply migrations");
    return [...enabled].map((r) => ({ ...r }));
  }
  if (opts.path !== undefined && !opts.path.trim())
    error("ERR_PATH", "Expected a source directory");
  const root = project(opts.cwd),
    dir = opts.path
      ? checkPath(
          root,
          path.resolve(opts.cwd || process.cwd(), opts.path),
          true,
        )
      : checkPath(root, "src");
  if (!exists(dir)?.isDirectory())
    error("ERR_PATH", "Expected a source directory");
  const files = [],
    changes = [],
    declinedCandidates = [];
  if (enabled.size) scan(root, dir, files);
  for (const file of files.sort()) {
    const before = read(root, file);
    let edits = [];
    if (file.endsWith(".css")) {
      if (enabled.has(selectors)) edits = css(before);
    } else if (
      before.includes("@astryxdesign/core") &&
      /tableProps|size|className|style/.test(before)
    ) {
      try {
        edits = jsx(before, enabled, (node, reason) =>
          declinedCandidates.push({ file, line: node.loc.start.line, reason }),
        );
      } catch (err) {
        error("ERR_PARSE", file + " " + err.message);
      }
    }
    if (!edits.length) continue;
    let text = before,
      end = text.length;
    for (const edit of edits.sort((a, b) => b.start - a.start)) {
      if (edit.end > end) error("ERR_CONFLICT", "Overlapping edits in " + file);
      text = text.slice(0, edit.start) + edit.value + text.slice(edit.end);
      end = edit.start;
    }
    if (!file.endsWith(".css"))
      parse(text, { plugins: ["typescript", "jsx"], sourceType: "module" });
    changes.push({
      file,
      text,
      before,
      rules: [...new Set(edits.map((e) => e.rule.name))],
    });
  }
  if (opts.apply) {
    if (declinedCandidates.length)
      error(
        "ERR_CONFLICT",
        "No changes written. " +
          declinedCandidates
            .map((x) => x.file + "#" + x.line + " " + x.reason)
            .join("\n"),
      );
    commit(root, changes);
  }
  return {
    from: opts.from,
    to: target,
    codemods: enabled.size,
    scope:
      "Four application rules for Table, Avatar, field styling and CSS indicators",
    sourcePathFound: true,
    filesChanged: changes.length,
    transformsApplied: changes.reduce((count, c) => count + c.rules.length, 0),
    modifiedFiles: changes.map((c) => c.file),
    changes: changes.map(({ file, rules }) => ({ file, rules })),
    declinedCandidates,
    complete: !declinedCandidates.length,
    applied: !!opts.apply,
  };
}
module.exports = { upgrade };
