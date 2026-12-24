"use strict";
const columns = require("vfast-string-width");
const { separate, paint, Presentation } = require("./terminal.cjs");
const commands = /[\x1b\x90\x98\x9b\x9d-\x9f]/;
const special = /[^\x20-\x7e]/;
let segmenter;

// All boundary indices refer to the text without terminal commands.
function boundaries(text, limit, trim, hard, words) {
  const ends = [];
  let used = 0;
  function cut(at) {
    if (used) ends.push(at);
    used = 0;
  }
  function divide(word, start) {
    if (!special.test(word)) {
      let taken = 0;
      while (taken < word.length) {
        if (used >= limit) cut(start + taken);
        const count = Math.min(limit - used, word.length - taken);
        taken += count;
        used += count;
      }
      return;
    }
    segmenter ??= new Intl.Segmenter("en", { granularity: "grapheme" });
    for (const { segment, index } of segmenter.segment(word)) {
      const size = columns(segment);
      if (used && used + size > limit) cut(start + index);
      used += size;
    }
  }
  let i = 0;
  while (i < text.length) {
    if (text[i] === " ") {
      if ((!trim || !words) && used >= limit) cut(i);
      if (!trim || (used > 0 && used < limit)) used++;
      i++;
      continue;
    }
    let end = text.indexOf(" ", i);
    if (end === -1) end = text.length;
    const word = text.slice(i, end);
    const width = special.test(word) ? columns(word) : word.length;
    if (used + width > limit) {
      // Prefer an intact word. For an oversized word, fill the current
      // line only if doing so saves a line compared with starting fresh.
      const needsOwnLine =
        hard && width > limit
          ? Math.ceil((used + width) / limit) > Math.ceil(width / limit)
          : words;
      if (used && needsOwnLine) cut(i);
      if ((hard || !words) && used + width > limit) {
        divide(word, i);
        i = end;
        continue;
      }
    }
    used += width;
    i = end;
  }
  ends.push(text.length);
  return ends;
}

function wrapAnsi(input, width, options = {}) {
  // Piped Clack outputs can have no columns. A very narrow terminal can
  // also leave no room after the guide. Always make at least one cell of progress.
  const limit =
    typeof width === "number" && !Number.isNaN(width)
      ? Math.max(1, Math.floor(width))
      : Infinity;
  const trim = options.trim !== false,
    words = options.wordWrap !== false,
    hard = !!options.hard;
  // A short untrimmed row needs no layout. Count even ANSI bytes in
  // this conservative bound. Never normalize a hyperlink's target.
  if (!trim && input.length <= limit && !/[\n\t]/.test(input)) {
    if (!/[^\x00-\x7f]/.test(input)) return input;
    if (input.length * 2 <= limit && !commands.test(input))
      return input.normalize();
  }
  let style;
  function line(raw) {
    let text, controls;
    if (commands.test(raw)) {
      ({ text, controls } = separate(raw));
      style ??= new Presentation();
    } else text = raw.normalize();
    if (!style && text.length <= limit && !special.test(text))
      return trim ? text.trim() : text;
    const ends = boundaries(text, limit, trim, hard, words);
    if (style) return paint(text, controls ?? [], ends, trim, style);
    let from = 0;
    return ends
      .map((to) => {
        let start = from;
        from = to;
        if (trim) {
          while (start < to && text[start] === " ") start++;
          while (to > start && text[to - 1] === " ") to--;
        }
        return text.slice(start, to);
      })
      .join("\n");
  }
  return input.includes("\n")
    ? input.split(/\r?\n/).map(line).join("\n")
    : line(input);
}
module.exports = { wrapAnsi };
