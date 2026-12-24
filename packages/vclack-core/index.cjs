"use strict";
const { EventEmitter } = require("node:events");
const { PassThrough } = require("node:stream");
const { emitKeypressEvents } = require("node:readline");
const { cursor, erase } = require("vsisteransi");
const { wrapAnsi } = require("vfast-wrap-ansi");
const width = require("vfast-string-width");

const cancelToken = Symbol("clack:cancel");
const isCancel = (value) => value === cancelToken;
const settings = {
  actions: new Set(["up", "down", "left", "right", "space", "enter", "cancel"]),
  aliases: new Map([
    ["j", "down"],
    ["k", "up"],
    ["l", "right"],
    ["h", "left"],
    ["\x03", "cancel"],
    ["escape", "cancel"],
  ]),
  withGuide: true,
  messages: { cancel: "Canceled", error: "Something went wrong" },
};
function updateSettings({ aliases, messages, withGuide }) {
  for (const [key, action] of Object.entries(aliases ?? {}))
    settings.aliases.set(key, action);
  Object.assign(settings.messages, messages);
  if (withGuide !== undefined) settings.withGuide = withGuide;
}
const getColumns = (out) => (out?.columns > 0 ? out.columns : 80);
const getRows = (out) => (out?.rows > 0 ? out.rows : 20);
function wrapTextWithPrefix(
  out,
  text,
  prefix,
  first = prefix,
  last = prefix,
  format,
) {
  const size = Math.max(1, getColumns(out) - width(prefix));
  const lines = wrapAnsi(text, size, { hard: true, trim: false }).split("\n");
  return lines
    .map(
      (line, i) =>
        (i === 0 ? first : i === lines.length - 1 ? last : prefix) +
        (format ? format(line, i) : line),
    )
    .join("\n");
}
function runValidation(check, value) {
  if (!check) return;
  const result =
    typeof check === "function"
      ? check(value)
      : check["~standard"].validate(value);
  if (typeof result?.then === "function")
    throw new TypeError("Validation must be synchronous");
  return typeof check === "function" ? result : result.issues?.[0]?.message;
}

// Count physical rows, including wrapped labels and the empty line after a newline.
function rows(text, out) {
  let n = -1;
  for (const line of text.split("\n"))
    n += Math.max(1, Math.ceil(width(line) / getColumns(out)));
  return n;
}
class Prompt {
  constructor(options) {
    this.config = options;
    this.input = options.input ?? process.stdin;
    this.output = options.output ?? process.stdout;
    this.events = new EventEmitter();
    this.state = "initial";
    this.error = "";
    this.value = options.initialValue;
    this.userInput = options.initialUserInput ?? "";
  }
  on(name, cb) {
    this.events.on(name, cb);
  }
  once(name, cb) {
    this.events.once(name, cb);
  }
  emit(name, ...args) {
    if (name !== "error" || this.events.listenerCount(name))
      this.events.emit(name, ...args);
  }
  interact(action) {
    return action === "enter";
  }
  prompt() {
    const { input, output, config } = this,
      { signal } = config;
    if (this.busy) return Promise.reject(new Error("Prompt already active"));
    if (signal?.aborted || input.readableEnded || input.destroyed) {
      this.state = "cancel";
      return Promise.resolve(cancelToken);
    }
    this.busy = true;
    return new Promise((resolve, reject) => {
      const raw = !!input.isRaw,
        flowing = input.readableFlowing === true;
      // readline attaches its decoder to the stream. Keep it off the shared stdin.
      const keyboard = new PassThrough();
      let done = false,
        hidden = false,
        previous,
        acquired = false;
      const draw = () => {
        const text = config.render.call(this);
        if (text === undefined) return;
        if (previous !== undefined)
          output.write(
            cursor.move(-999, -rows(previous, output)) + erase.down(),
          );
        output.write(text);
        previous = text;
      };
      const finish = (state, error) => {
        if (done) return;
        done = true;
        try {
          if (!error) {
            this.state = state;
            this.emit(state, this.value);
            draw();
            output.write("\n");
          }
        } catch (err) {
          error = err;
        } finally {
          input.removeListener("data", data);
          input.removeListener("error", fail);
          input.removeListener("end", cancel);
          input.removeListener("close", cancel);
          output.removeListener?.("resize", resize);
          signal?.removeEventListener("abort", cancel);
          keyboard.removeListener("keypress", press);
          keyboard.destroy();
          this.busy = false;
          try {
            if (acquired) input.setRawMode(raw);
          } catch (err) {
            error ??= err;
          }
          try {
            if (!flowing) input.pause?.();
          } catch (err) {
            error ??= err;
          }
          try {
            if (hidden) output.write(cursor.show);
          } catch (err) {
            error ??= err;
          }
          try {
            this.emit("finalize");
          } catch (err) {
            error ??= err;
          }
        }
        if (error) reject(error);
        else resolve(state === "cancel" ? cancelToken : this.value);
      };
      const cancel = () => finish("cancel");
      const fail = (err) => finish("error", err ?? new Error("Input failed"));
      const resize = () => {
        if (!done)
          try {
            draw();
          } catch (err) {
            fail(err);
          }
      };
      const data = (chunk) => {
        if (!done)
          try {
            keyboard.write(chunk);
          } catch (err) {
            fail(err);
          }
      };
      const press = (ch, key) => {
        if (done) return;
        try {
          this.emit("key", ch, key);
          if (
            (key.ctrl && (key.name === "c" || key.name === "d")) ||
            key.name === "escape"
          )
            return cancel();
          const action =
            key.name === "return"
              ? "enter"
              : this.editable
                ? key.name
                : (settings.aliases.get(ch) ??
                  settings.aliases.get(key.name) ??
                  key.name);
          if (action === "cancel") return cancel();
          const before = this.value,
            prior = this.userInput;
          if (settings.actions.has(action)) this.emit("cursor", action);
          const submit = this.interact(action, ch, key);
          if (before !== this.value) this.emit("value", this.value);
          if (prior !== this.userInput) this.emit("userInput", this.userInput);
          this.state = "active";
          if (submit) {
            const issue = runValidation(config.validate, this.value);
            if (!issue) return finish("submit");
            this.error = issue.message ?? String(issue);
            this.state = "error";
          }
          if (done) return;
          this.emit(this.state, this.value);
          draw();
        } catch (err) {
          fail(err);
        }
      };
      try {
        emitKeypressEvents(keyboard);
        keyboard.on("keypress", press);
        if (input.isTTY && input.setRawMode && !raw) {
          input.setRawMode(true);
          acquired = true;
        }
        input.on("error", fail);
        input.on("end", cancel);
        input.on("close", cancel);
        signal?.addEventListener("abort", cancel, { once: true });
        output.on?.("resize", resize);
        this.emit("beforePrompt");
        if (done) return;
        output.write(cursor.hide);
        hidden = true;
        this.emit("initial", this.value);
        draw();
        if (!done) {
          input.on("data", data);
          input.resume?.();
        }
      } catch (err) {
        fail(err);
      }
    });
  }
}
class SelectPrompt extends Prompt {
  constructor(opts) {
    super(opts);
    this.options = opts.options;
    let first = -1;
    for (let i = 0; i < this.options.length; i++) {
      const option = this.options[i];
      if (option.disabled) continue;
      if (first === -1) first = i;
      if (
        opts.initialValue !== undefined &&
        option.value === opts.initialValue
      ) {
        first = i;
        break;
      }
    }
    if (first < 0) throw new RangeError("A selectable option is required");
    this.cursor = first;
    this.value = this.options[first].value;
  }
  interact(action) {
    const distance =
      action === "up" || action === "left"
        ? -1
        : action === "down" || action === "right"
          ? 1
          : 0;
    const n = this.options.length;
    if (distance)
      for (let j = 1; j <= n; j++) {
        const i = (this.cursor + distance * j + n) % n;
        if (!this.options[i].disabled) {
          this.cursor = i;
          this.value = this.options[i].value;
          break;
        }
      }
    return action === "enter" && !this.options[this.cursor].disabled;
  }
}
class ConfirmPrompt extends Prompt {
  constructor(opts) {
    super(opts);
    this.value = !!opts.initialValue;
  }
  get cursor() {
    return this.value ? 0 : 1;
  }
  interact(action, ch) {
    if (ch && /^[yn]$/i.test(ch)) {
      this.value = ch.toLowerCase() === "y";
      this.emit("confirm", this.value);
      return true;
    }
    if (["left", "right", "up", "down", "space"].includes(action))
      this.value = !this.value;
    return action === "enter";
  }
}
let segmenter;
class TextPrompt extends Prompt {
  constructor(opts) {
    super(opts);
    this.editable = true;
    this.userInput = opts.initialUserInput ?? opts.initialValue ?? "";
    this.cursor = this.userInput.length;
  }
  get userInputWithCursor() {
    const text = this.userInput;
    return this.state === "submit"
      ? text
      : text.slice(0, this.cursor) + "█" + text.slice(this.cursor);
  }
  boundary(direction) {
    const i = this.cursor,
      s = this.userInput;
    if (!/[^\x00-\x7f]/.test(s))
      return Math.max(0, Math.min(s.length, i + direction));
    segmenter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
    const part = segmenter.segment(s).containing(direction < 0 ? i - 1 : i);
    return part ? part.index + (direction < 0 ? 0 : part.segment.length) : i;
  }
  interact(action, ch, key) {
    const text = this.userInput,
      i = this.cursor;
    if (action === "enter") {
      this.value = text || this.config.defaultValue || "";
      return true;
    }
    if (action === "left" || action === "right")
      this.cursor = this.boundary(action === "left" ? -1 : 1);
    else if (action === "home" || (key.ctrl && action === "a")) this.cursor = 0;
    else if (action === "end" || (key.ctrl && action === "e"))
      this.cursor = text.length;
    else if (action === "backspace") {
      this.cursor = this.boundary(-1);
      this.userInput = text.slice(0, this.cursor) + text.slice(i);
    } else if (action === "delete")
      this.userInput = text.slice(0, i) + text.slice(this.boundary(1));
    else if (key.ctrl && action === "u") {
      this.userInput = text.slice(i);
      this.cursor = 0;
    } else if (ch && !key.ctrl && !key.meta && !/[\x00-\x1f\x7f]/.test(ch)) {
      this.userInput = text.slice(0, i) + ch + text.slice(i);
      this.cursor += ch.length;
    }
    this.value = this.userInput;
    return false;
  }
}
module.exports = {
  Prompt,
  SelectPrompt,
  ConfirmPrompt,
  TextPrompt,
  settings,
  updateSettings,
  isCancel,
  getColumns,
  getRows,
  runValidation,
  wrapTextWithPrefix,
};
