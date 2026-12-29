"use strict";
const fs = require("node:fs");
const { promisify } = require("node:util");
const { tmpdir } = require("node:os");
const { resolve, join } = require("node:path");
const { randomUUID } = require("node:crypto");

const open = promisify(fs.open);
const close = promisify(fs.close);
const stat = promisify(fs.fstat);
const live = new Set();
let graceful = false;
function setGracefulCleanup() {
  if (graceful) return;
  graceful = true;
  process.once("exit", () => {
    for (const remove of live) {
      try {
        remove();
      } catch {
        /* Continue with the other files. */
      }
    }
  });
}

function component(text) {
  if (
    typeof text !== "string" ||
    /[\\/\0]/.test(text) ||
    text === "." ||
    text === ".."
  )
    throw new TypeError("Expected a single filename component");
  return text;
}
function plan(options = {}) {
  const {
    tmpdir: base = tmpdir(),
    prefix = "tmp",
    postfix = "",
    name,
    mode = 0o600,
    tries = 3,
    keep = false,
    detachDescriptor = false,
    discardDescriptor = false,
  } = options;
  if (options.dir !== undefined || options.template !== undefined)
    throw new TypeError("Use tmpdir and filename components");
  if (detachDescriptor && discardDescriptor)
    throw new TypeError("Choose one descriptor policy");
  if (!Number.isSafeInteger(tries) || tries < 1)
    throw new RangeError("Expected positive tries");
  if (!Number.isInteger(mode) || mode < 0 || mode > 0o777)
    throw new RangeError("Invalid file mode");
  component(prefix);
  component(postfix);
  if (name !== undefined && !component(name))
    throw new TypeError("Expected a filename");
  const dir = resolve(base);
  return {
    keep,
    detachDescriptor,
    discardDescriptor,
    mode,
    tries: name === undefined ? tries : 1,
    path: () =>
      join(
        dir,
        name ??
          prefix +
            "-" +
            process.pid +
            "-" +
            randomUUID() +
            (postfix ? "-" + postfix : ""),
      ),
  };
}

function track(plan, name, fd, identity, sync) {
  const same = (stats) =>
    stats.dev === identity.dev && stats.ino === identity.ino;
  let owns = !plan.detachDescriptor && !plan.discardDescriptor,
    removed = false,
    flight;
  function finish() {
    removed = true;
    live.delete(remove);
  }
  // jscodeshift closes fd itself. By the time cleanup runs the descriptor
  // number (or the old pathname) can already identify a different file.
  function remove() {
    if (removed) return;
    if (owns) {
      try {
        if (same(fs.fstatSync(fd, { bigint: true }))) fs.closeSync(fd);
      } catch (e) {
        if (e.code !== "EBADF") throw e;
      }
      owns = false;
    }
    try {
      if (same(fs.lstatSync(name, { bigint: true }))) fs.unlinkSync(name);
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
    finish();
  }
  async function release() {
    if (removed) return;
    if (owns) {
      try {
        if (same(await stat(fd, { bigint: true }))) await close(fd);
      } catch (e) {
        if (e.code !== "EBADF") throw e;
      }
      owns = false;
    }
    try {
      if (same(await fs.promises.lstat(name, { bigint: true })))
        await fs.promises.unlink(name);
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
    finish();
  }
  function removeAsync(callback) {
    flight ??= release().finally(() => {
      flight = undefined;
    });
    flight.then(
      () => callback?.(),
      (error) => callback?.(error),
    );
  }
  if (graceful && !plan.keep) live.add(remove);
  return {
    name,
    fd: plan.discardDescriptor ? undefined : fd,
    removeCallback: sync ? remove : removeAsync,
  };
}

function fileSync(options) {
  const opts = plan(options);
  for (let attempt = 1; ; attempt++) {
    const name = opts.path();
    let fd;
    try {
      fd = fs.openSync(name, "wx+", opts.mode);
    } catch (error) {
      if (error.code === "EEXIST" && attempt < opts.tries) continue;
      throw error;
    }
    try {
      const identity = fs.fstatSync(fd, { bigint: true });
      if (opts.discardDescriptor) fs.closeSync(fd);
      return track(opts, name, fd, identity, true);
    } catch (error) {
      try {
        fs.closeSync(fd);
      } catch {}
      try {
        fs.unlinkSync(name);
      } catch {}
      throw error;
    }
  }
}

async function create(options) {
  const opts = plan(options);
  for (let attempt = 1; ; attempt++) {
    const name = opts.path();
    let fd;
    try {
      fd = await open(name, "wx+", opts.mode);
    } catch (error) {
      if (error.code === "EEXIST" && attempt < opts.tries) continue;
      throw error;
    }
    try {
      const identity = await stat(fd, { bigint: true });
      if (opts.discardDescriptor) await close(fd);
      return track(opts, name, fd, identity, false);
    } catch (error) {
      await close(fd).catch(() => {});
      await fs.promises.unlink(name).catch(() => {});
      throw error;
    }
  }
}
function file(options, callback) {
  if (typeof options === "function") {
    callback = options;
    options = undefined;
  }
  if (typeof callback !== "function")
    throw new TypeError("Expected a file callback");
  create(options).then(
    ({ name, fd, removeCallback }) => callback(null, name, fd, removeCallback),
    callback,
  );
}
exports.setGracefulCleanup = setGracefulCleanup;
exports.file = file;
exports.fileSync = fileSync;
Object.defineProperty(exports, "tmpdir", { enumerable: true, get: tmpdir });
