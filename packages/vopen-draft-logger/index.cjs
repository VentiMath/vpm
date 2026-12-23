"use strict";
const { isNodeProcess } = require("vis-node-process");
const { format } = require("voutvariant");

const styles = {
  debug: [90, ""],
  info: [34, ""],
  success: [32, "✔ "],
  warning: [33, "⚠ "],
  error: [31, "✖ "],
};
const paint = (n, text) => "\x1b[" + n + "m" + text + "\x1b[0m";
const two = (n) => String(n).padStart(2, "0");
function clock(date) {
  return [
    two(date.getHours()),
    two(date.getMinutes()),
    two(date.getSeconds()),
    String(date.getMilliseconds()).padStart(3, "0"),
  ].join(":");
}
function describe(value) {
  try {
    return value !== null && typeof value === "object"
      ? (JSON.stringify(value) ?? String(value))
      : String(value);
  } catch {
    return "[unserializable]";
  }
}
const ignore = () => {};
class Logger {
  #name;
  #enabled;
  #level;
  #server;
  constructor(name) {
    this.#name = name;
    this.#server = isNodeProcess();
    const settings = this.#server ? globalThis.process.env : globalThis;
    const flag = settings.DEBUG;
    this.#enabled =
      flag === true ||
      flag === 1 ||
      flag === "1" ||
      flag === "true" ||
      (typeof flag === "string" && flag !== "" && name.startsWith(flag));
    this.#level = settings.LOG_LEVEL;
  }
  extend(domain) {
    return new Logger(this.#name + ":" + domain);
  }
  only(prepare) {
    if (this.#enabled) prepare();
  }
  #accept(level) {
    return this.#enabled && (!this.#level || this.#level === level);
  }
  debug(message, ...args) {
    if (this.#accept("debug")) this.#write("debug", message, args);
  }
  success(message, ...args) {
    if (this.#accept("success")) this.#write("success", message, args);
  }
  warning(message, ...args) {
    if (this.#accept("warning")) this.#write("warning", message, args);
  }
  error(message, ...args) {
    if (this.#accept("error")) this.#write("error", message, args);
  }
  info(message) {
    if (!this.#accept("info")) return ignore;
    // Interceptors call info on every request. Materialize optional arguments only for active sinks.
    this.#write("info", message, Array.prototype.slice.call(arguments, 1));
    const start = performance.now();
    return (end, ...rest) =>
      this.#write("info", end, rest, performance.now() - start);
  }
  #write(level, message, args, elapsed) {
    const [color, marker] = styles[level];
    const stamp = paint(level === "info" ? 90 : color, clock(new Date()));
    const tag = paint(color, marker + "[" + this.#name + "]");
    const body =
      level === "debug" ? paint(color, describe(message)) : describe(message);
    const time =
      elapsed === undefined ? "" : " " + paint(90, elapsed.toFixed(2) + "ms");
    const text = stamp + " " + tag + " " + body + time;
    const writer =
      level === "warning" ? "warn" : level === "error" ? "error" : "log";
    const values = args.map(describe);
    if (this.#server) {
      const stream =
        writer === "log"
          ? globalThis.process.stdout
          : globalThis.process.stderr;
      if (stream?.write) {
        stream.write(format(text, ...values) + "\n");
        return;
      }
    }
    console[writer](text, ...values);
  }
}
module.exports = { Logger };
