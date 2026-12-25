"use strict";
const { Stream } = require("node:stream");
const { Buffer } = require("node:buffer");

// Only redraw commands may cross the mask. A single write can contain
// both cursor movement and echoed text, including an entire prompt.
const redraw = /^(?:\x1b\[[?0-9;]*[ABCDEFGHJKSTfhlmsu])+/;
const breaks = /[\r\n\u2028\u2029]/;
function mask(value, replacement) {
  if (!breaks.test(value)) return replacement.repeat(value.length);
  return value.replace(/./g, () => replacement);
}
function source(stream) {
  this.input = stream;
}
function forward(stream, method, args) {
  const { input, output } = stream;
  if (output) output[method]?.(...args);
  if (input && input !== output) input[method]?.(...args);
}

// readline mutates the echo state around synchronous writes. Muted bytes
// must never enter a queue that can drain after unmute().
class MuteStream extends Stream {
  constructor(options) {
    super();
    this.readable = true;
    this.writable = true;
    this.muted = false;
    this.replace = options?.replace;
    this.label = options?.prompt;
    this.redrawing = false;
    this.on("pipe", source);
  }
  get isTTY() {
    return this.tty ?? (this.output ?? this.input)?.isTTY ?? false;
  }
  set isTTY(value) {
    this.tty = value;
  }
  get columns() {
    return (this.output ?? this.input)?.columns;
  }
  get rows() {
    return (this.output ?? this.input)?.rows;
  }
  pipe(destination, options) {
    this.output = destination;
    return super.pipe(destination, options);
  }
  pause() {
    return this.input?.pause?.();
  }
  resume() {
    return this.input?.resume?.();
  }
  mute() {
    this.muted = true;
  }
  unmute() {
    this.muted = false;
    if (this.redrawing) this.redrawing = false;
  }
  write(chunk) {
    if (!this.writable) return;
    if (!this.muted) {
      this.emit("data", chunk);
      return;
    }
    if (!this.replace) return true;
    let text =
      typeof chunk === "string" ? chunk : Buffer.from(chunk).toString();
    const prefix = text.charCodeAt(0) === 27 && redraw.exec(text);
    if (prefix) {
      this.redrawing = true;
      this.emit("data", prefix[0]);
      text = text.slice(prefix[0].length);
      if (!text) return true;
    }
    if (this.redrawing && this.label && text.startsWith(this.label)) {
      this.emit("data", this.label);
      text = text.slice(this.label.length);
    }
    this.redrawing = false;
    this.emit("data", mask(text, this.replace));
  }
  end(last) {
    if (!this.writable) return;
    if (last != null) this.write(last);
    this.writable = false;
    this.readable = false;
    this.emit("end");
  }
  destroy(...args) {
    forward(this, "destroy", args);
  }
  destroySoon(...args) {
    forward(this, "destroySoon", args);
  }
  close(...args) {
    forward(this, "close", args);
  }
}
module.exports = MuteStream;
