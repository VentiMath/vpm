"use strict";

const measure = require("vstring-width");
const strip = require("vstrip-ansi");
const wrapText = require("vwrap-ansi");

function cells(s) {
  return /^[ -~]*$/.test(s) ? s.length : measure(s);
}
const spaces = (n) => " ".repeat(Math.max(n, 0));
function checked(n) {
  if (!Number.isSafeInteger(n) || n < 0 || n > 1_000_000)
    throw new RangeError("Invalid terminal dimension");
  return n;
}

function column(spec) {
  if (typeof spec !== "string") {
    if (spec.width != null) checked(spec.width);
    if (spec.padding != null) spec.padding.forEach(checked);
    return { ...spec, text: spec.text ?? "", padding: spec.padding?.slice() };
  }
  const text = spec.includes("\x1b") ? strip(spec) : spec;
  return {
    text: spec,
    padding: [
      0,
      text.length - text.trimEnd().length,
      0,
      text.length - text.trimStart().length,
    ],
  };
}

// Split a tabular string into rows with a shared first-column stop. Let
// the description keep at least half the available width.
function table(text, width) {
  const rows = text.split("\n").map((line) => line.split("\t"));
  let stop = 0;
  for (const parts of rows)
    if (parts.length > 1) stop = Math.max(stop, cells(parts[0]));
  stop = Math.min(Math.floor(width / 2), stop);
  return rows.map((parts) =>
    parts.map((s, i) => {
      const field = column(s);
      field.text = s.trim();
      if (parts.length > 1 && i === 0) field.width = stop;
      return field;
    }),
  );
}

function layout(field, share, wrap) {
  const { text, align, border } = field;
  const [top = 0, right = 0, bottom = 0, left = 0] = field.padding ?? [];
  const frame = border ? 4 : 0;
  const width =
    field.width ??
    (wrap ? Math.max(share, 1 + left + right + frame) : cells(text));
  const inner = Math.max(1, width - left - right - frame);
  const hardWrap = wrap && (text.length > inner || /[^\x20-\x7e]/.test(text));
  const lines = (
    hardWrap ? wrapText(text, inner, { hard: true }) : wrap ? text.trim() : text
  ).split("\n");
  const rendered = [];
  for (const line of lines) {
    const remaining = Math.max(0, inner - cells(line));
    const inset =
      align === "right"
        ? remaining
        : align === "center"
          ? Math.floor(remaining / 2)
          : 0;
    const body = spaces(inset) + line + spaces(remaining - inset);
    rendered.push(
      spaces(left) + (border ? "| " + body + " |" : body) + spaces(right),
    );
  }
  if (border) {
    const edge = "-".repeat(inner + 2);
    rendered.unshift(spaces(left) + "." + edge + "." + spaces(right));
    rendered.push(spaces(left) + "'" + edge + "'" + spaces(right));
  }
  return {
    top,
    height: top + rendered.length + bottom,
    lines: rendered,
    width,
  };
}

function rowLines(row, width, wrap) {
  let available = width,
    flexible = 0;
  for (const field of row) {
    if (field.width == null) flexible++;
    else available -= field.width;
  }
  const share = flexible ? Math.floor(available / flexible) : 0;
  const columns = row.map((field) => layout(field, share, wrap));
  const height = columns.reduce((max, c) => Math.max(c.height, max), 1);
  const lines = [];
  for (let y = 0; y < height; y++) {
    let line = "";
    for (const c of columns) line += c.lines[y - c.top] ?? spaces(c.width);
    lines.push(line);
  }
  return lines;
}

class Display {
  constructor({ width, wrap = true } = {}) {
    this.width = checked(width || process.stdout.columns || 80);
    this.wrap = wrap;
    this.rows = [];
  }
  resetOutput() {
    this.rows.length = 0;
  }
  div(...specs) {
    if (!specs.length) specs.push("");
    if (
      this.wrap &&
      specs.length === 1 &&
      typeof specs[0] === "string" &&
      /[\t\n]/.test(specs[0])
    ) {
      const grid = table(specs[0], this.width);
      for (const row of grid) this.rows.push(row);
      return grid.at(-1);
    }
    const row = specs.map(column);
    this.rows.push(row);
    return row;
  }
  span(...specs) {
    this.div(...specs).span = true;
  }
  toString() {
    const output = [];
    let attach = false;
    for (const row of this.rows) {
      const lines = rowLines(row, this.width, this.wrap);
      // A span joins its last line to the next row's first line when
      // the next row already reserves enough space for that prefix.
      if (attach) {
        const prior = output.at(-1);
        const occupied = cells(prior);
        const indent = lines[0].length - lines[0].trimStart().length;
        if (!this.wrap || occupied <= indent) {
          output.pop();
          lines[0] = prior + (this.wrap ? lines[0].slice(occupied) : lines[0]);
        }
      }
      for (const line of lines) output.push(line.trimEnd());
      attach = row.span;
    }
    return output.join("\n");
  }
}
module.exports = (options) => new Display(options);
