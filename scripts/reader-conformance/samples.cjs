"use strict";
const parser = require("@babel/parser"),
  { execFileSync } = require("node:child_process"),
  { posix } = require("node:path");
function extract(cwd, ref) {
  if (!cwd || !/^[a-f0-9]{40}$/.test(ref))
    throw Error("Expected checkout and revision");
  const git = (...args) =>
    execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      maxBuffer: 4 * 1024 * 1024,
    });
  const names = git(
    "grep",
    "-l",
    "-E",
    "<(FuseHighlight|FuseExample)([[:space:]]|$)",
    ref,
    "--",
    "src/**/*.tsx",
  )
    .trim()
    .split("\n");
  const samples = [];
  let dynamic = 0;
  for (const full of names) {
    const file = full.slice(ref.length + 1),
      src = git("show", full),
      imports = new Map();
    const ast = parser.parse(src, {
      sourceType: "module",
      plugins: ["jsx", "typescript"],
    });
    for (const n of ast.program.body)
      if (n.type === "ImportDeclaration" && n.source.value.endsWith("?raw"))
        imports.set(
          n.specifiers[0].local.name,
          n.source.value.startsWith(".")
            ? posix.join(posix.dirname(file), n.source.value.slice(0, -4))
            : n.source.value
                .slice(0, -4)
                .replace(/^@\//, "src/")
                .replace(/^@i18n\//, "src/@i18n/"),
        );
    function visit(n) {
      if (!n || typeof n !== "object") return;
      if (n.type === "JSXElement") {
        const head = n.openingElement,
          attr = (key) =>
            head.attributes.find((a) => a.name?.name === key)?.value;
        if (head.name.name === "FuseExample") {
          const raw = imports.get(attr("raw")?.expression?.name);
          if (raw)
            samples.push([
              "javascript",
              git("show", ref + ":" + raw).trimEnd(),
            ]);
          else dynamic++;
        }
        if (head.name.name === "FuseHighlight") {
          const lang = /\blanguage-([\w-]+)/.exec(
            attr("className")?.value,
          )?.[1];
          const child = n.children.find(
            (x) => x.type === "JSXExpressionContainer",
          )?.expression;
          let value =
            child?.type === "StringLiteral"
              ? child.value
              : child?.type === "TemplateLiteral" &&
                  child.expressions.length === 0
                ? child.quasis[0].value.cooked
                : null;
          if (imports.has(child?.name))
            value = git("show", ref + ":" + imports.get(child.name));
          if (!lang || value == null) dynamic++;
          else {
            const lines = value.split("\n");
            if (!lines[0]?.trim()) lines.shift();
            if (!lines.at(-1)?.trim()) lines.pop();
            const indent = lines[0]?.search(/\S|$/) ?? 0;
            samples.push([
              lang,
              lines.map((line) => line.slice(indent)).join("\n"),
            ]);
          }
        }
      }
      for (const child of Object.values(n))
        if (typeof child === "object") visit(child);
    }
    visit(ast.program);
  }
  return { samples, dynamic };
}
module.exports = extract;
