"use strict";

const { segments } = require("vstrip-ansi");
const sgr = /^(?:\x1b\[|\x9b)([\d;:]*)m$/;
const link = /^(\x1b\]|\x9d)8;[^;]*;([\s\S]*?)(\x07|\x1b\\|\x9c)$/;
const reset = new Map([
  [1, 22],
  [2, 22],
  [3, 23],
  [4, 24],
  [5, 25],
  [6, 25],
  [7, 27],
  [8, 28],
  [9, 29],
  [21, 24],
  [53, 55],
]);

// Keep terminal commands at visible-text offsets. A space in a control
// string cannot become a word boundary, and link targets stay byte exact.
function separate(line) {
  let text = "";
  const controls = [];
  for (const [part, control] of segments(line)) {
    if (control) controls.push({ at: text.length, raw: part });
    else text += part.normalize();
  }
  return { text, controls };
}

class Presentation {
  styles = new Map();
  hyperlink;
  accept(raw) {
    const url = link.exec(raw);
    if (url) {
      this.hyperlink = url[2]
        ? { start: raw, end: url[1] + "8;;" + url[3] }
        : undefined;
      return;
    }
    const parts = sgr.exec(raw);
    if (!parts) return;
    const params = parts[1].split(";");
    for (let i = 0; i < params.length; i++) {
      const start = i;
      const n = Number(params[i].split(":")[0]);
      if (n === 0) {
        this.styles.clear();
        continue;
      }
      let off = reset.get(n);
      if ((n >= 30 && n <= 37) || (n >= 90 && n <= 97) || n === 38) off = 39;
      if ((n >= 40 && n <= 47) || (n >= 100 && n <= 107) || n === 48) off = 49;
      if (n === 58) off = 59;
      if (off === undefined) {
        for (const [key, style] of this.styles)
          if (style.off === n) this.styles.delete(key);
        continue;
      }
      // Palette and RGB arguments are values, even when one is zero.
      if ((n === 38 || n === 48 || n === 58) && !params[i].includes(":")) {
        if (params[i + 1] === "5") i += 2;
        else if (params[i + 1] === "2") i += 4;
        else continue;
        if (i >= params.length) break;
      }
      const key = n === 1 || n === 2 ? n : off;
      const on = params.slice(start, i + 1).join(";");
      this.styles.set(key, { on, off });
    }
  }
  break() {
    let stop = "",
      start = "";
    for (const { on, off } of this.styles.values()) {
      stop = "\x1b[" + off + "m" + stop;
      start += "\x1b[" + on + "m";
    }
    if (this.hyperlink) {
      stop = this.hyperlink.end + stop;
      start += this.hyperlink.start;
    }
    return stop + "\n" + start;
  }
}

function closes(raw) {
  const url = link.exec(raw);
  if (url) return !url[2];
  const match = sgr.exec(raw);
  return (
    !!match &&
    match[1]
      .split(";")
      .every((x) => /^(?:0?|2[2-59]|27|28|39|49|55|59)$/.test(x))
  );
}

// Only inserted newlines suspend styling. A reset at the exact boundary
// belongs to the previous run, an opening command to the following run.
function paint(text, controls, ends, trim, style) {
  let from = 0,
    k = 0,
    out = "";
  for (const end of ends) {
    let left = from,
      right = end;
    if (trim) {
      while (left < right && text[left] === " ") left++;
      while (right > left && text[right - 1] === " ") right--;
    }
    let cursor = left;
    while (k < controls.length) {
      const { at, raw } = controls[k];
      if (at > end || (at === end && end !== text.length && !closes(raw)))
        break;
      if (at > cursor) out += text.slice(cursor, Math.min(right, at));
      cursor = Math.max(cursor, at);
      out += raw;
      style.accept(raw);
      k++;
    }
    if (cursor < right) out += text.slice(cursor, right);
    if (end !== text.length) out += style.break();
    from = end;
  }
  return out;
}
module.exports = { separate, paint, Presentation };
