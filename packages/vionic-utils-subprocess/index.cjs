"use strict";

const path = require("node:path");
const { homedir } = require("node:os");
const { fork: launchModule } = require("node:child_process");
const { StringDecoder } = require("node:string_decoder");
const { spawn } = require("vcross-spawn");
const { concurrentFilter } = require("vionic-utils-array");
const { isExecutableFile } = require("vionic-utils-fs");
const { createProcessEnv, getPathParts } = require("vionic-utils-process");
const { WritableStreamBuffer } = require("vionic-utils-stream");

const windows = path.sep === "\\";
const ERROR_COMMAND_NOT_FOUND = "ERR_SUBPROCESS_COMMAND_NOT_FOUND";
const ERROR_NON_ZERO_EXIT = "ERR_SUBPROCESS_NON_ZERO_EXIT";
const ERROR_SIGNAL_EXIT = "ERR_SUBPROCESS_SIGNAL_EXIT";
const TILDE_PATH_REGEX = /^~(?=[\\/]|$)/;

function expandTildePath(dir) {
  return TILDE_PATH_REGEX.test(dir) ? homedir() + dir.slice(1) : dir;
}

function convertPATH(value = process.env.PATH ?? "") {
  if (!value.includes("~")) return value;
  return getPathParts(value).map(expandTildePath).join(path.delimiter);
}

async function findExecutables(program, options = {}) {
  if (program.includes(path.sep) || (windows && program.includes("/")))
    return [program];
  const dirs = getPathParts(options.PATH);
  let names = [program];
  if (windows) {
    const raw =
      options.PATHEXT ?? (process.env.PATHEXT || ".COM;.EXE;.BAT;.CMD");
    const exts = getPathParts(raw.toLowerCase());
    if (!exts.includes(path.extname(program).toLowerCase())) {
      names = exts.map((ext) => program + ext);
    }
  }
  // Extension order takes precedence over PATH order for Ionic on Windows.
  const matches = [];
  for (const name of names) {
    const candidates = dirs.map((dir) => path.join(dir, name));
    for (const match of await concurrentFilter(candidates, isExecutableFile))
      matches.push(match);
  }
  return matches;
}

async function which(program, options) {
  const matches = await findExecutables(program, options);
  if (matches.length) return matches[0];
  throw Object.assign(new Error(program + " cannot be found within PATH"), {
    code: "ENOENT",
  });
}

function fork(file, args = [], options) {
  return launchModule(file, Array.from(args), options);
}

class SubprocessError extends Error {
  constructor(message, details) {
    super(message);
    this.name = "SubprocessError";
    Object.assign(this, details);
  }
}

function finished(child) {
  const done = new Promise((resolve, reject) => {
    function failed(cause) {
      child.off("close", closed);
      reject(
        cause.code === "ENOENT"
          ? new SubprocessError("Command not found.", {
              code: ERROR_COMMAND_NOT_FOUND,
              cause,
            })
          : new SubprocessError("Command error.", { cause }),
      );
    }
    function closed(exitCode, signal) {
      child.off("error", failed);
      if (signal)
        reject(
          new SubprocessError("Signal exit from subprocess.", {
            code: ERROR_SIGNAL_EXIT,
            signal,
          }),
        );
      else if (exitCode)
        reject(
          new SubprocessError("Non-zero exit from subprocess.", {
            code: ERROR_NON_ZERO_EXIT,
            exitCode,
          }),
        );
      else resolve();
    }
    child.once("error", failed);
    child.once("close", closed);
  });
  return Object.assign(done, { p: child });
}

// One byte buffer for both streams. Record a boundary only when the source
// changes. Separate decoders keep split characters intact across stderr writes.
async function capture(child, combined) {
  const bytes = new WritableStreamBuffer();
  const boundaries = [];
  let channel = 0;
  function stderr(chunk) {
    if (channel === 0) {
      boundaries.push(bytes.size);
      channel = 1;
    }
    bytes.write(chunk);
  }
  function stdout(chunk) {
    if (channel === 1) {
      boundaries.push(bytes.size);
      channel = 0;
    }
    bytes.write(chunk);
  }
  const done = finished(child);
  child.stdout?.on("data", stdout);
  child.stderr?.on("data", stderr);
  let failure;
  try {
    await done;
  } catch (e) {
    failure = e;
  } finally {
    child.stdout?.off("data", stdout);
    child.stderr?.off("data", stderr);
  }
  const data = bytes.consume();
  let text;
  if (!boundaries.length) text = data.toString();
  else {
    const decoders = [new StringDecoder(), new StringDecoder()];
    const parts = [];
    let start = 0;
    boundaries.push(data.length);
    for (let i = 0; i < boundaries.length; i++) {
      const end = boundaries[i];
      const side = i % 2;
      if (!side || combined || failure)
        parts.push(decoders[side].write(data.subarray(start, end)));
      start = end;
    }
    text = parts.join("") + decoders[0].end() + decoders[1].end();
  }
  if (failure) {
    failure.output = text;
    throw failure;
  }
  return text;
}

class Subprocess {
  #program;
  #config;
  constructor(program, args = [], options = {}) {
    this.#program = program;
    this.name = path.basename(program);
    this.args = Array.from(args);
    this.#config = options;
  }
  get options() {
    const env = createProcessEnv(this.#config.env ?? process.env);
    env.PATH = convertPATH(typeof env.PATH === "string" ? env.PATH : undefined);
    return { ...this.#config, env };
  }
  spawn(options = this.options) {
    return spawn(this.#program, this.args, options);
  }
  run() {
    return finished(this.spawn());
  }
  async output() {
    return capture(this.spawn({ ...this.options, stdio: "pipe" }), false);
  }
  async combinedOutput() {
    return capture(this.spawn({ ...this.options, stdio: "pipe" }), true);
  }
}

module.exports = {
  Subprocess,
  SubprocessError,
  spawn,
  fork,
  which,
  findExecutables,
  convertPATH,
  expandTildePath,
  TILDE_PATH_REGEX,
  ERROR_COMMAND_NOT_FOUND,
  ERROR_NON_ZERO_EXIT,
  ERROR_SIGNAL_EXIT,
};
