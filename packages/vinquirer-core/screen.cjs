"use strict";
const controls = require("vinquirer-ansi");
const cliWidth = require("vcli-width");
const wrap = require("vwrap-ansi");
const widthOf = require("vstring-width");
const { stripVTControlCharacters: plain } = require("node:util");

function rows(text, width) {
  const parts = [];
  for (const line of text.split("\n")) {
    const wrapped =
      line.length <= width && /^[ -~]*$/.test(line)
        ? line
        : wrap(line, width, { hard: true, trim: false });
    for (const row of wrapped.split("\n")) parts.push(row.trimEnd());
  }
  return parts;
}

class Screen {
  constructor(rl) {
    this.rl = rl;
    this.height = 0;
    this.below = 0;
    this.column = 0;
  }
  write(text) {
    const gate = this.rl.output;
    gate.unmute();
    try {
      gate.write(text);
    } finally {
      gate.mute();
    }
  }
  reposition() {
    const { cols } = this.rl.getCursorPos();
    if (cols !== this.column) {
      this.column = cols;
      this.write(controls.cursorTo(cols));
    }
  }
  draw(frame) {
    const [body, hint] = Array.isArray(frame) ? frame : [frame];
    const rl = this.rl;
    const tail = plain(body.slice(body.lastIndexOf("\n") + 1));
    // Readline already counts the editable suffix, even for a masked view.
    rl.setPrompt(tail.slice(0, Math.max(0, tail.length - rl.line.length)));
    const cursor = rl.getCursorPos();
    const width = cliWidth({ output: rl.output, defaultWidth: 80 });
    const lines = rows(body, width);
    const cells = widthOf(tail);
    if (cells % width === 0) lines.push("");
    const extra = hint ? rows(hint, width) : [];
    const below =
      Math.max(0, Math.floor(cells / width) - cursor.rows) + extra.length;
    const rewind =
      controls.cursorDown(this.below) + controls.eraseLines(this.height);
    const content = lines.concat(extra).join("\n");
    this.height = lines.length + extra.length;
    this.below = below;
    this.column = cursor.cols;
    this.write(
      rewind +
        content +
        controls.cursorUp(below) +
        controls.cursorTo(cursor.cols),
    );
  }
  finish(clear) {
    const end = clear ? controls.eraseLines(this.height) : "\n";
    this.write(controls.cursorDown(this.below) + end + controls.cursorShow);
  }
}
module.exports = Screen;
