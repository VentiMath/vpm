"use strict";

const { emitKeypressEvents } = require("node:readline");
const { EventEmitter } = require("node:events");
const color = require("vkleur");
const { cursor, erase, beep } = require("vsisteransi");
const width = require("vstring-width");

const cancel = Symbol("cancel");
let segmenter;
function split(text) {
  if (/^[\x20-\x7e]*$/.test(text)) return text.split("");
  segmenter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return Array.from(segmenter.segment(text), (part) => part.segment);
}

// Decode keys on a private emitter. Never install readline's persistent
// keypress decoder on a caller's stdin. Preserve a pasted second answer.
function session(input) {
  const parser = new EventEmitter();
  emitKeypressEvents(parser);
  const pending = [];
  let head = 0,
    waiting,
    stopped = false,
    error,
    cr = false;
  const raw = Boolean(input.isRaw),
    active = input.readableFlowing === true;
  function flush() {
    if (!waiting) return;
    const { resolve, reject } = waiting;
    waiting = undefined;
    if (error) reject(error);
    else if (head < pending.length) {
      resolve(pending[head++]);
      if (head === pending.length) {
        pending.length = 0;
        head = 0;
      }
    } else resolve(null);
  }
  parser.on("keypress", (text, key) => {
    const skip = cr && key.sequence === "\n";
    cr = key.sequence === "\r";
    if (!skip) {
      pending.push({ text, key });
      flush();
    }
  });
  function data(chunk) {
    parser.emit("data", chunk);
  }
  function finish() {
    stopped = true;
    flush();
  }
  function fail(reason) {
    error = reason;
    finish();
  }
  function close() {
    input.off("data", data);
    input.off("end", finish);
    input.off("close", finish);
    input.off("error", fail);
    parser.removeAllListeners();
    if (input.isTTY && !raw) input.setRawMode?.(false);
    if (!active) input.pause?.();
  }
  try {
    if (input.isTTY && !raw) input.setRawMode?.(true);
    input.on("error", fail);
    input.on("end", finish);
    input.on("close", finish);
    input.on("data", data);
    if (input.readableEnded || input.destroyed) finish();
    else input.resume?.();
  } catch (e) {
    close();
    throw e;
  }
  return {
    input,
    close,
    get buffered() {
      return head < pending.length && !error;
    },
    take() {
      const event = pending[head++];
      if (head === pending.length) {
        pending.length = 0;
        head = 0;
      }
      return event;
    },
    read() {
      return new Promise((resolve, reject) => {
        waiting = { resolve, reject };
        if (stopped || head < pending.length) flush();
      });
    },
  };
}

function label(value) {
  return String(value).replace(/[\x00-\x1f\x7f-\x9f]/g, " ");
}
function screen(output) {
  let rows = 0,
    below = 0;
  const tty = Boolean(output.isTTY);
  return (frame, done = false, back = 0) => {
    if (!tty) {
      if (done || !rows) output.write(frame + "\n");
      rows = 1;
      return;
    }
    const cols = output.columns > 0 ? output.columns : 80;
    const clear = rows
      ? (below ? cursor.down(below) : "") + erase.lines(rows)
      : "";
    if (done) {
      output.write(clear + frame + cursor.show + "\n");
      return;
    }
    let suffix = "";
    rows = 0;
    below = 0;
    let end = 0;
    for (const line of frame.split("\n")) {
      // The prompt separator and selection marker are single-column glyphs.
      end = /^[\x20-\x7e›❯]*$/.test(line) ? line.length : width(line);
      rows += Math.max(1, Math.ceil(end / cols));
    }
    if (back) {
      const pos = Math.max(0, end - back);
      below = Math.max(
        0,
        Math.floor((end - 1) / cols) - Math.floor(pos / cols),
      );
      suffix = (below ? cursor.up(below) : "") + cursor.to(pos % cols);
    }
    output.write(clear + frame + suffix);
  };
}

async function question(q, reader, output) {
  const select = q.type === "select",
    confirm = q.type === "confirm";
  const list = select ? q.choices : [];
  if (select && !list?.length)
    throw new RangeError("A select prompt needs choices");
  let index =
    select &&
    Number.isInteger(q.initial) &&
    q.initial >= 0 &&
    q.initial < list.length
      ? q.initial
      : 0;
  const initial = q.type === "text" ? String(q.initial ?? "") : "";
  let chars = [],
    at = 0;
  const title = label(q.message);
  const draw = screen(output);
  const limit = Math.max(
    1,
    Math.min(q.optionsPerPage || 10, (output.rows || 24) - 2),
  );
  const choiceTitle = (i) => label(list[i].title);
  const complete = (answer, text) => {
    draw(color.green("✔") + " " + title + " › " + label(text), true);
    return answer;
  };
  if (select || confirm) {
    if (output.isTTY) output.write(cursor.hide);
  }
  try {
    for (;;) {
      // A pasted line can deliver many keys together. Only paint when
      // the input queue empties or the question is complete.
      if (!reader.buffered) {
        let frame = color.cyan("?") + " " + title + " › ",
          back = 0;
        if (select) {
          const first = Math.min(
            Math.max(0, index - Math.floor(limit / 2)),
            Math.max(0, list.length - limit),
          );
          for (let i = first; i < Math.min(first + limit, list.length); i++) {
            const row = choiceTitle(i);
            frame += "\n" + (i === index ? color.cyan("❯ " + row) : "  " + row);
          }
        } else if (confirm) frame += q.initial ? "(Y/n)" : "(y/N)";
        else {
          frame += chars.length ? chars.join("") : color.dim(label(initial));
          back = chars.length
            ? width(chars.slice(at).join(""))
            : width(initial);
        }
        draw(frame, false, back);
      }
      const event = reader.buffered ? reader.take() : await reader.read();
      if (
        !event ||
        event.key.name === "escape" ||
        (event.key.ctrl && ["c", "d"].includes(event.key.name))
      ) {
        draw(color.red("✖") + " " + title, true);
        return cancel;
      }
      const { key, text } = event;
      const enter = key.name === "return" || key.name === "enter";
      if (select) {
        if (enter || key.name === "space")
          return complete(list[index].value, choiceTitle(index));
        if (key.name === "up") index = (index + list.length - 1) % list.length;
        else if (key.name === "down" || key.name === "tab")
          index = (index + 1) % list.length;
        else if (key.name === "home") index = 0;
        else if (key.name === "end") index = list.length - 1;
        else if (output.isTTY) output.write(beep);
      } else if (confirm) {
        if (enter || /^[yn]$/i.test(text ?? "")) {
          const yes = enter ? Boolean(q.initial) : text.toLowerCase() === "y";
          return complete(yes, yes ? "yes" : "no");
        }
      } else if (enter) {
        const value = chars.join("") || initial;
        return complete(value, value);
      } else if (key.name === "tab") {
        chars = split(initial);
        at = chars.length;
      } else if (key.name === "left") at = Math.max(0, at - 1);
      else if (key.name === "right") at = Math.min(chars.length, at + 1);
      else if (key.name === "home" || (key.ctrl && key.name === "a")) at = 0;
      else if (key.name === "end" || (key.ctrl && key.name === "e"))
        at = chars.length;
      else if (key.name === "backspace") {
        if (at) chars.splice(--at, 1);
      } else if (key.name === "delete") chars.splice(at, 1);
      else if (
        text &&
        !key.ctrl &&
        !key.meta &&
        !/[\x00-\x1f\x7f-\x9f]/.test(text)
      ) {
        if (text.length === 1 && text.charCodeAt(0) < 127) {
          chars.splice(at++, 0, text);
          continue;
        }
        const left = chars.slice(0, at).join("") + text;
        chars = split(left + chars.slice(at).join(""));
        at = split(left).length;
      }
    }
  } catch (e) {
    if (output.isTTY) output.write(cursor.show);
    throw e;
  }
}

const injected = [];
async function prompt(questions, options = {}) {
  const answers = {};
  let reader;
  function release() {
    const current = reader;
    reader = undefined;
    current?.close();
  }
  try {
    for (const q of Array.isArray(questions) ? questions : [questions]) {
      if (!["select", "confirm", "text"].includes(q.type))
        throw new TypeError("Unsupported prompt type");
      let value;
      if (injected.length) {
        value = injected.shift();
        if (value instanceof Error) value = cancel;
        else if (value === undefined) value = q.initial;
      } else {
        const input = q.stdin ?? process.stdin;
        if (reader?.input !== input) {
          release();
          reader = session(input);
        }
        value = await question(q, reader, q.stdout ?? process.stdout);
      }
      if (value === cancel) {
        release();
        if (!(await options.onCancel?.(q, answers))) break;
        continue;
      }
      Object.defineProperty(answers, q.name, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
      if (await options.onSubmit?.(q, value, answers)) break;
    }
    return answers;
  } finally {
    release();
  }
}
prompt.prompt = prompt;
prompt.inject = (values) => {
  for (const value of values) injected.push(value);
};
module.exports = prompt;
