"use strict";
// Store control strings once. Several distinct styles share a closing code.
const codes = Object.create(null);
function add(name, enter, leave) {
  const on = "\x1b[" + enter + "m",
    off = "\x1b[" + leave + "m";
  codes[name] = { on, off, resume: off + on };
}
add("reset", 0, 0);
add("bold", 1, 22);
add("dim", 2, 22);
add("italic", 3, 23);
add("underline", 4, 24);
add("inverse", 7, 27);
add("hidden", 8, 28);
add("strikethrough", 9, 29);
add("gray", 90, 39);
codes.grey = codes.gray;
for (const [index, name] of "black red green yellow blue magenta cyan white"
  .split(" ")
  .entries()) {
  add(name, 30 + index, 39);
  add("bg" + name[0].toUpperCase() + name.slice(1), 40 + index, 49);
}
function enabled() {
  const { env = {}, stdout } = globalThis.process ?? {};
  if (
    env.TERM === "dumb" ||
    env.NODE_DISABLE_COLORS ||
    env.NO_COLOR !== undefined
  )
    return false;
  return (
    !!stdout?.isTTY ||
    (env.FORCE_COLOR !== undefined && env.FORCE_COLOR !== "0")
  );
}
function paint(style, text) {
  const { on, off, resume } = style;
  if (text.includes("\x1b") && text.includes(off))
    text = text.replaceAll(off, resume);
  return on + text + off;
}
module.exports = { codes, enabled, paint };
