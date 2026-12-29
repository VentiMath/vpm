"use strict";
const { encode } = require("vsourcemap-codec");
const { Buffer } = require("node:buffer");

class MagicStringError extends Error {
  constructor(message) {
    super(message);
    this.name = "MagicStringError";
  }
}
class SourceMap {
  constructor(data) {
    this.version = 3;
    this.file = data.file;
    this.sources = data.sources;
    this.sourcesContent = data.sourcesContent;
    this.names = data.names;
    this.mappings = encode(data.mappings);
  }
  toString() {
    return JSON.stringify(this);
  }
  toUrl() {
    return (
      "data:application/json;charset=utf-8;base64," +
      Buffer.from(this.toString()).toString("base64")
    );
  }
}
function sourceName(file, source) {
  if (!source) return file || "";
  if (!file) return source;
  const from = file.split("/"),
    to = source.split("/");
  from.pop();
  let i = 0;
  while (i < from.length && i < to.length - 1 && from[i] === to[i]) i++;
  return "../".repeat(from.length - i) + to.slice(i).join("/");
}
function word(code) {
  return (
    code === 95 ||
    (code >= 48 && code <= 57) ||
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122)
  );
}
function newline(code) {
  return code === 10 || code === 13 || code === 8232 || code === 8233;
}

// Walk the source once. Copy spans advance both cursors together. In a
// replacement the generated cursor moves independently, anchored to the
// first replaced source position. Columns are UTF-16 offsets.
function trace(source, edits, hires) {
  let line = [],
    column = 0,
    originalLine = 0,
    originalColumn = 0,
    cursor = 0;
  const rows = [line];
  // An edit can join a CR and LF that were separate in the source.
  let afterCR = false;
  function lineBreak(code) {
    if (!(afterCR && code === 10)) {
      line = [];
      rows.push(line);
      column = 0;
    }
    afterCR = code === 13;
  }
  function sourceSpan(end, copy) {
    let inWord = false,
      first = true;
    while (cursor < end) {
      const code = source.charCodeAt(cursor++);
      if (newline(code)) {
        if (code === 13 && source.charCodeAt(cursor) === 10) originalColumn++;
        else {
          originalLine++;
          originalColumn = 0;
        }
        if (copy) lineBreak(code);
        first = true;
        inWord = false;
        continue;
      }
      if (copy) {
        afterCR = false;
        const atWord = hires === "boundary" && word(code);
        if (
          first ||
          hires === true ||
          (hires === "boundary" && !(atWord && inWord))
        )
          line.push([column, 0, originalLine, originalColumn]);
        first = false;
        inWord = atWord;
        column++;
      }
      originalColumn++;
    }
  }
  if (edits)
    for (const { start, end, text } of edits) {
      sourceSpan(start, true);
      let fresh = true;
      for (let i = 0; i < text.length; i++) {
        const code = text.charCodeAt(i);
        if (fresh && !(afterCR && code === 10))
          line.push([column, 0, originalLine, originalColumn]);
        fresh = newline(code);
        if (fresh) lineBreak(code);
        else {
          afterCR = false;
          column++;
        }
      }
      sourceSpan(end, false);
    }
  sourceSpan(source.length, true);
  return rows;
}

function merge(existing, changes) {
  if (!existing) return changes;
  const out = [];
  let i = 0,
    j = 0;
  while (i < existing.length || j < changes.length) {
    const a = existing[i],
      b = changes[j];
    if (!b || (a && a.end <= b.start)) out.push(existing[i++]);
    else if (!a || b.end <= a.start) out.push(changes[j++]);
    else if (a.start === b.start && a.end === b.end) {
      out.push(b);
      i++;
      j++;
    } else throw new MagicStringError("Overlapping edits in original source");
  }
  return out;
}

class MagicString {
  #original;
  get original() {
    return this.#original;
  }
  #edits = null;
  #rendered;
  constructor(source, options = {}) {
    if (typeof source !== "string") throw new TypeError("Expected source text");
    if (options.offset || options.indentExclusionRanges)
      throw new MagicStringError("Unsupported editing options");
    this.#original = source;
    this.filename = options.filename;
  }
  #apply(changes) {
    if (changes) {
      const list = merge(this.#edits, changes);
      this.#edits = list;
      this.#rendered = undefined;
    }
    return this;
  }
  #replace(needle, replacement, all) {
    if (typeof needle !== "string" || typeof replacement !== "string")
      throw new TypeError("Expected a literal search string and replacement");
    if (!needle.length)
      throw new MagicStringError("Expected a nonempty search string");
    const source = this.original;
    let pos = source.indexOf(needle);
    if (pos < 0) return this;
    const expand = replacement.includes("$");
    let changes;
    do {
      const end = pos + needle.length;
      const text = expand
        ? replacement.replace(/\$([$&`'])/g, (_, kind) => {
            if (kind === "$") return "$";
            if (kind === "&") return needle;
            return kind === "`" ? source.slice(0, pos) : source.slice(end);
          })
        : replacement;
      if (text !== needle) (changes ??= []).push({ start: pos, end, text });
      if (!all) break;
      pos = source.indexOf(needle, end);
    } while (pos >= 0);
    return this.#apply(changes);
  }
  replaceAll(search, replacement) {
    return this.#replace(search, replacement, true);
  }
  replace(search, replacement) {
    return this.#replace(search, replacement, false);
  }
  overwrite(start, end, text) {
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 0 ||
      end <= start ||
      end > this.original.length
    )
      throw new RangeError("Expected a nonempty source range");
    if (typeof text !== "string")
      throw new TypeError("Expected replacement text");
    return this.#apply([{ start, end, text }]);
  }
  remove(start, end) {
    return this.overwrite(start, end, "");
  }
  hasChanged() {
    return this.#edits !== null && this.toString() !== this.original;
  }
  toString() {
    if (!this.#edits) return this.original;
    if (this.#rendered !== undefined) return this.#rendered;
    let output = "",
      pos = 0;
    for (const { start, end, text } of this.#edits) {
      output += this.original.slice(pos, start) + text;
      pos = end;
    }
    return (this.#rendered = output + this.original.slice(pos));
  }
  generateDecodedMap({
    source,
    file,
    hires = false,
    includeContent = false,
  } = {}) {
    if (hires !== true && hires !== false && hires !== "boundary")
      throw new MagicStringError("Unknown source map resolution");
    const target = file?.replaceAll("\\", "/");
    return {
      file: target?.split("/").pop(),
      sources: [sourceName(target, source?.replaceAll("\\", "/"))],
      sourcesContent: includeContent ? [this.original] : undefined,
      names: [],
      x_google_ignoreList: undefined,
      mappings: trace(this.original, this.#edits, hires),
      rangeMappings: undefined,
    };
  }
  generateMap(options) {
    return new SourceMap(this.generateDecodedMap(options));
  }
}
module.exports = {
  __esModule: true,
  default: MagicString,
  MagicString,
  MagicStringError,
  SourceMap,
};
