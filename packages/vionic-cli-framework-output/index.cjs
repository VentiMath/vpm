"use strict";
const { EventEmitter } = require("node:events");
const {
  TTY_WIDTH,
  indent,
  sliceAnsi,
  stringWidth,
  stripAnsi,
  wordWrap,
  EscapeCode,
} = require("vionic-utils-terminal");
const LOGGER_LEVELS = Object.freeze({
  DEBUG: 10,
  INFO: 20,
  WARN: 30,
  ERROR: 40,
});
const plain = (text) => text;
const NO_COLORS = Object.freeze({
  strong: plain,
  weak: plain,
  input: plain,
  success: plain,
  failure: plain,
  ancillary: plain,
  log: { DEBUG: plain, INFO: plain, WARN: plain, ERROR: plain },
});
const ICON_SUCCESS = "✔",
  ICON_FAILURE = "✖";

function duration([seconds, nanos]) {
  const ms = seconds * 1000 + nanos / 1e6;
  if (ms < 1) return (ms * 1000).toFixed(2) + "μs";
  if (ms < 1000) return ms.toFixed(2) + "ms";
  return (ms / 1000).toFixed(2) + "s";
}

class Spinner {
  constructor(frames = Array.from("⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏")) {
    this.frames = frames;
    this.i = 0;
  }
  frame() {
    this.i = (this.i + 1) % this.frames.length;
    return this.frames[this.i];
  }
}

class Task extends EventEmitter {
  #title;
  #timer;
  #start;
  constructor({ msg = "", tickInterval } = {}) {
    super();
    this.running = false;
    this.#title = msg;
    this.tickInterval = tickInterval;
  }
  get msg() {
    return this.#title;
  }
  set msg(value) {
    this.#title = value;
    this.tick();
  }
  start() {
    if (this.running) return this;
    this.#start = process.hrtime();
    this.running = true;
    if (this.tickInterval > 0) {
      this.#timer = setInterval(() => this.tick(), this.tickInterval);
      this.#timer.unref?.();
    }
    return this;
  }
  tick() {
    if (this.running) this.emit("tick");
    return this;
  }
  progress(done, total) {
    this.progressRatio = total > 0 ? done / total : 0;
    return this.tick();
  }
  clear() {
    this.emit("clear");
    return this;
  }
  #finish(success) {
    if (!this.running) return this;
    clearInterval(this.#timer);
    this.#timer = undefined;
    const elapsedTime = process.hrtime(this.#start);
    this.running = false;
    this.emit("tick");
    this.clear();
    this.emit("end", { elapsedTime, success });
    this.emit(success ? "success" : "failure");
    return this;
  }
  succeed() {
    return this.#finish(true);
  }
  fail() {
    return this.#finish(false);
  }
  end() {
    return this.succeed();
  }
}

class TaskChain extends EventEmitter {
  #active;
  #options;
  constructor({ taskOptions } = {}) {
    super();
    this.#options = taskOptions;
  }
  next(msg) {
    this.#active?.succeed();
    const task = new Task({ ...this.#options, msg });
    this.#active = task;
    this.emit("next", task);
    return task.start();
  }
  end() {
    const task = this.#active;
    this.#active = undefined;
    task?.succeed();
    this.emit("end", task);
    return this;
  }
  fail() {
    const task = this.#active;
    this.#active = undefined;
    task?.fail();
    this.emit("failure", task);
    return this;
  }
}

class StreamOutputStrategy {
  constructor({ stream = process.stdout, colors = NO_COLORS } = {}) {
    this.stream = stream;
    this.colors = colors;
  }
  write(msg) {
    return this.stream.write(msg);
  }
  createTaskChain() {
    const chain = new TaskChain();
    chain.on("next", (task) =>
      task.once("end", ({ success, elapsedTime }) => {
        const c = this.colors;
        const icon = success
          ? c.success(ICON_SUCCESS)
          : c.failure(ICON_FAILURE);
        const result = success
          ? c.weak("in " + duration(elapsedTime))
          : c.failure(c.weak("- failed!"));
        this.write(icon + " " + task.msg + " " + result + "\n");
      }),
    );
    return chain;
  }
}

class TTYOutputStrategy extends StreamOutputStrategy {
  #rows = 0;
  #clear() {
    if (!this.#rows) return;
    this.stream.write(EscapeCode.eraseLines(this.#rows));
    this.#rows = 0;
  }
  write(msg) {
    // Commit log lines outside the transient frame. A later tick must
    // never erase the preceding warning or the final task result.
    this.#clear();
    return super.write(msg);
  }
  createTaskChain() {
    const chain = super.createTaskChain();
    chain.on("next", (task) => {
      task.tickInterval = 50;
      const spinner = new Spinner();
      const draw = () => {
        const strong = this.colors.strong;
        const ratio = task.progressRatio;
        const progress = ratio
          ? " (" + strong((ratio * 100).toFixed(2) + "%") + ")"
          : "";
        const frame = strong(spinner.frame()) + " " + task.msg + progress + " ";
        const erase = EscapeCode.eraseLines(this.#rows || 1);
        const columns =
          this.stream.columns > 0 ? this.stream.columns : Infinity;
        this.#rows = 0;
        for (const line of frame.split("\n"))
          this.#rows += Math.max(1, Math.ceil(stringWidth(line) / columns));
        this.stream.write(erase + frame);
      };
      task.on("tick", draw);
      task.once("clear", () => this.#clear());
      task.once("end", () => task.off("tick", draw));
    });
    return chain;
  }
}

function tagsFor(colors) {
  return new Map(
    Object.entries(LOGGER_LEVELS).map(([key, value]) => [
      value,
      colors.weak("[") +
        "\x1b[40m" +
        colors.strong(colors.log[key](key)) +
        "\x1b[49m" +
        colors.weak("]"),
    ]),
  );
}

class Logger {
  #output;
  #tags;
  #wrap;
  constructor({
    output = new StreamOutputStrategy(),
    formatterOptions = {},
    level = LOGGER_LEVELS.INFO,
  } = {}) {
    this.level = level;
    this.#output = output;
    this.#tags = formatterOptions.tags ?? tagsFor(output.colors);
    this.#wrap = formatterOptions.wrap;
  }
  createRecord(msg, level, format) {
    return { logger: this, msg, level, format };
  }
  log({ msg, level, format }) {
    if (level !== undefined && level < this.level) return;
    let text = msg;
    if (format !== false) {
      const tag = this.#tags.get(level);
      const prefix = tag ? tag + " " : "";
      const indentation = stringWidth(prefix);
      const lines =
        this.#wrap === false
          ? msg.split("\n").join("\n" + indent(indentation))
          : wordWrap(msg, { ...this.#wrap, indentation });
      text = prefix + lines;
    }
    this.#output.write(text.endsWith("\n") ? text : text + "\n");
  }
  msg(text) {
    this.log(this.createRecord(text));
  }
  debug(text) {
    this.log(this.createRecord(text, LOGGER_LEVELS.DEBUG));
  }
  info(text) {
    this.log(this.createRecord(text, LOGGER_LEVELS.INFO));
  }
  warn(text) {
    this.log(this.createRecord(text, LOGGER_LEVELS.WARN));
  }
  error(text) {
    this.log(this.createRecord(text, LOGGER_LEVELS.ERROR));
  }
}
function createDefaultLogger(options) {
  return new Logger(options);
}

module.exports = {
  createDefaultLogger,
  Logger,
  StreamOutputStrategy,
  TTYOutputStrategy,
  TaskChain,
  Task,
  Spinner,
  LOGGER_LEVELS,
  NO_COLORS,
  ICON_SUCCESS,
  ICON_FAILURE,
  TTY_WIDTH,
  indent,
  sliceAnsi,
  stringWidth,
  stripAnsi,
  wordWrap,
};
