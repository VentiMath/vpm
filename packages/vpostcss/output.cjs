"use strict";
const path = require("node:path");
function mappings(opts) {
  const { SourceMapGenerator, SourceMapConsumer } = require("vsource-map-js");
  const to = opts.to || opts.from || "to.css",
    directory = opts.to ? path.dirname(path.resolve(to)) : process.cwd();
  const map = new SourceMapGenerator({
    file: path.relative(directory, path.resolve(to)).split(path.sep).join("/"),
  });
  const seen = new Map();
  function mark(n, pos, line, column) {
    const input = n.source?.input;
    if (!input || !pos) return;
    let source = seen.get(input);
    if (!source) {
      source = input.file
        ? encodeURI(
            path.relative(directory, input.file).split(path.sep).join("/"),
          ).replace(/#/g, "%23")
        : "<no source>";
      seen.set(input, source);
      if (opts.map.sourcesContent !== false)
        map.setSourceContent(source, input.css);
    }
    map.addMapping({
      source,
      original: { line: pos.line, column: pos.column - 1 },
      generated: { line, column },
    });
  }
  function finish() {
    const prev = opts.map.prev;
    if (prev) {
      const consumer =
        prev instanceof SourceMapConsumer
          ? prev
          : new SourceMapConsumer(
              typeof prev.toJSON === "function" ? prev.toJSON() : prev,
            );
      for (const [input, name] of seen)
        if (input.file === path.resolve(opts.from || to)) {
          map.applySourceMap(consumer, name, path.dirname(name));
          break;
        }
    }
    return map;
  }
  return { mark, finish };
}
function print(top, opts = {}) {
  const track = opts.map ? mappings(opts) : null;
  let css = "",
    line = 1,
    column = 0,
    style;
  function write(text) {
    if (!text) return;
    css += text;
    if (!track) return;
    const newline = text.lastIndexOf("\n");
    if (newline < 0) {
      column += text.length;
      return;
    }
    for (let i = text.indexOf("\n"); i !== -1; i = text.indexOf("\n", i + 1))
      line++;
    column = text.length - newline - 1;
  }
  // Imported conditions create new wrapper rules. Derive spacing from the
  // document they join while leaving the imported declarations untouched.
  function defaults() {
    if (style) return style;
    style = {};
    top.walk?.((n) => {
      if (n.type === "decl") style.colon ??= n.raws.between;
      if (n.type !== "decl" && n.type !== "comment")
        style.open ??= n.raws.between;
      if (n.nodes?.length) style.close ??= n.raws.after;
    });
    return style;
  }
  function body(node) {
    const children = node.nodes;
    let last = children.length - 1;
    while (last >= 0 && children[last].type === "comment") last--;
    for (let i = 0; i < children.length; i++) {
      const n = children[i];
      write(
        n.raws.before ?? (node.type === "root" ? (i ? "\n" : "") : "\n    "),
      );
      emit(n, i < last || !!node.raws.semicolon);
    }
    write(
      node.raws.after ??
        (node.type === "root" || !children.length
          ? ""
          : (defaults().close ?? "\n")),
    );
  }
  function emit(n, semi) {
    const r = n.raws;
    if (n.type === "root") {
      body(n);
      return;
    }
    if (track) track.mark(n, n.source?.start, line, column);
    if (n.type === "comment") {
      write("/*" + (r.left ?? " ") + n.text + (r.right ?? " ") + "*/");
    } else if (n.type === "decl") {
      const value = r.value?.value === n.value ? r.value.raw : n.value;
      write(
        n.prop +
          (r.between ?? defaults().colon ?? ": ") +
          value +
          (n.important ? (r.important ?? " !important") : "") +
          (semi ? ";" : ""),
      );
    } else {
      if (n.type === "rule") write(n.selector);
      else
        write("@" + n.name + (r.afterName ?? (n.params ? " " : "")) + n.params);
      if (n.nodes) {
        write((r.between ?? defaults().open ?? " ") + "{");
        body(n);
        write("}");
      } else write((r.between ?? "") + (semi ? ";" : ""));
    }
    if (track && (n.type !== "decl" || semi))
      track.mark(n, n.source?.end, line, Math.max(0, column - 1));
  }
  emit(top, false);
  if (!track) return { css };
  const map = track.finish();
  const inline =
    opts.map.inline !== false && typeof opts.map.annotation !== "string";
  if (inline || opts.map.annotation !== false) {
    const url = inline
      ? "data:application/json;base64," +
        Buffer.from(map.toString()).toString("base64")
      : opts.map.annotation ||
        path.basename(opts.to || opts.from || "to.css") + ".map";
    css +=
      (css.includes("\r\n") ? "\r\n" : "\n") +
      "/*# sourceMappingURL=" +
      url +
      " */";
  }
  return { css, map: inline ? undefined : map };
}
module.exports = { print };
