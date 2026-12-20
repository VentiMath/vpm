"use strict";

const names = ["debug", "verbose", "info", "warn", "error", "silent"];
const LogLevel = {};
for (const [index, name] of names.entries()) {
  LogLevel[index] = name.toUpperCase();
  LogLevel[LogLevel[index]] = index;
}
Object.freeze(LogLevel);

function numeric(value) {
  if (Number.isInteger(value) && value >= 0 && value < names.length)
    return value;
  throw new TypeError("Invalid log level");
}
function levelOf(value) {
  return numeric(typeof value === "string" ? names.indexOf(value) : value);
}
function handler(value) {
  if (typeof value !== "function")
    throw new TypeError("Expected a log handler");
  return value;
}

// Each broadcast replaces all prior per-instance choices. A later constructor
// starts with its own defaults. Neither setting needs to hold a list of clients.
let levelVersion = 0;
let broadcastLevel = LogLevel.INFO;
let observer = null;
let overrides = null;

function setLogLevel(value) {
  broadcastLevel = levelOf(value);
  levelVersion++;
}

function printable(arg) {
  switch (typeof arg) {
    case "string":
      return arg;
    case "boolean":
    case "number":
      return String(arg);
    case "object":
      if (arg !== null) {
        try {
          if (Error.isError ? Error.isError(arg) : arg instanceof Error)
            return arg.message;
          return JSON.stringify(arg);
        } catch {
          // Cyclic or unprintable objects still belong in the raw argument list.
        }
      }
  }
}

function setUserLogHandler(callback, options) {
  let next = null;
  if (callback !== null) {
    handler(callback);
    const min =
      options?.level === undefined ? undefined : levelOf(options.level);
    next = (logger, level, ...args) => {
      if (level < (min ?? logger.logLevel)) return;
      let message = "";
      for (const arg of args) {
        const word = printable(arg);
        if (word) message = message ? message + " " + word : word;
      }
      callback({
        level: names[level],
        message,
        args,
        type: logger.name,
      });
    };
  }
  observer = next;
  overrides = null;
}

const channels = ["log", "log", "info", "warn", "error"];
function consoleOutput(logger, level, ...args) {
  print(logger, level, args);
}
function print(logger, level, args) {
  if (level < logger.logLevel) return;
  console[channels[level]](
    "[" + new Date().toISOString() + "]  " + logger.name + ":",
    ...args,
  );
}

class Logger {
  #version = levelVersion;
  #level = LogLevel.INFO;
  #sink = consoleOutput;

  constructor(name) {
    this.name = name;
    if (observer !== null) (overrides ??= new WeakMap()).set(this, null);
  }
  get logLevel() {
    return this.#version === levelVersion ? this.#level : broadcastLevel;
  }
  set logLevel(value) {
    this.#level = numeric(value);
    this.#version = levelVersion;
  }
  setLogLevel(value) {
    this.logLevel = levelOf(value);
  }

  get logHandler() {
    return this.#sink;
  }
  set logHandler(value) {
    this.#sink = handler(value);
  }
  get userLogHandler() {
    const local = overrides?.get(this);
    return local === undefined ? observer : local;
  }
  set userLogHandler(value) {
    if (value !== null) handler(value);
    (overrides ??= new WeakMap()).set(this, value);
  }

  #send(level, args) {
    this.userLogHandler?.(this, level, ...args);
    if (this.#sink === consoleOutput) return print(this, level, args);
    this.#sink(this, level, ...args);
  }
  debug(...args) {
    this.#send(LogLevel.DEBUG, args);
  }
  log(...args) {
    this.#send(LogLevel.VERBOSE, args);
  }
  info(...args) {
    this.#send(LogLevel.INFO, args);
  }
  warn(...args) {
    this.#send(LogLevel.WARN, args);
  }
  error(...args) {
    this.#send(LogLevel.ERROR, args);
  }
}
module.exports = { Logger, LogLevel, setLogLevel, setUserLogHandler };
