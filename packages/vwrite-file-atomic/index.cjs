"use strict";
const fs = require("node:fs");
const { promises: io } = fs;
const { randomUUID } = require("node:crypto");
const { resolve, dirname, join } = require("node:path");
const { onExit } = require("vsignal-exit");

const pending = new Map();
function request(filename, data, options) {
  const file = resolve(filename);
  const opts =
    typeof options === "string" ? { encoding: options } : (options ?? {});
  const { mode, chown, tmpfileCreated, encoding, fsync } = opts;
  if (
    mode != null &&
    mode !== false &&
    (!Number.isInteger(mode) || mode < 0 || mode > 0o7777)
  )
    throw new TypeError("Expected a numeric file mode or false");
  if (
    chown != null &&
    chown !== false &&
    ![chown.uid, chown.gid].every((id) => Number.isInteger(id) && id >= 0)
  )
    throw new TypeError("Expected numeric uid and gid");
  if (tmpfileCreated != null && typeof tmpfileCreated !== "function")
    throw new TypeError("Expected a temporary file callback");
  // Snapshot mutable views before the request can wait behind another writer.
  let bytes;
  if (typeof data === "string") bytes = Buffer.from(data, encoding ?? "utf8");
  else if (ArrayBuffer.isView(data))
    bytes = Buffer.from(
      new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
    );
  else throw new TypeError("Expected text or a byte view");
  return {
    file,
    bytes,
    mode,
    chown: chown ? { uid: chown.uid, gid: chown.gid } : chown,
    tmpfileCreated,
    flush: fsync !== false,
  };
}

function settings(item, info) {
  if (info && !info.isFile()) {
    const code = info.isDirectory() ? "EISDIR" : "EINVAL";
    throw Object.assign(new Error("Not a regular file: " + item.file), {
      code,
      path: item.file,
    });
  }
  const mode = item.mode ?? (info ? info.mode & 0o777 : undefined);
  const owner = item.chown ?? (process.platform === "win32" ? undefined : info);
  return { mode, owner, createMode: typeof mode === "number" ? 0o600 : 0o666 };
}
function needsOwner(owner, current) {
  return owner && (owner.uid !== current.uid || owner.gid !== current.gid);
}
// Independent of the basename so even a maximum-length target fits.
// The exclusive create is authoritative if names collide.
function sibling(path) {
  return join(dirname(path), ".vpm-" + randomUUID());
}
// Keep the identity of the open file. The creation notification may move
// it or reassign its path. Never commit or clean up a known replacement.
function staging(name) {
  let identity;
  function verify(current) {
    if (
      identity &&
      (identity.ino !== current.ino || identity.dev !== current.dev)
    )
      throw Object.assign(new Error("Staging file was replaced"), {
        code: "ESTALE",
        path: name,
      });
  }
  function discard() {
    try {
      verify(fs.lstatSync(name));
      fs.unlinkSync(name);
    } catch {
      /* Preserve the original failure and any replacement file. */
    }
  }
  const stop = onExit(discard);
  return {
    expose(created, callback) {
      identity = created;
      if (callback) {
        callback(name);
        verify(fs.lstatSync(name));
      }
    },
    verify,
    finish(committed) {
      stop();
      if (!committed) discard();
    },
  };
}

async function replace(item) {
  let path = item.file,
    info;
  try {
    info = await io.lstat(path);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (info?.isSymbolicLink()) {
    path = await io.realpath(path);
    info = await io.stat(path);
  }
  const { mode, owner, createMode } = settings(item, info);
  let name, handle;
  for (let tries = 0; ; tries++) {
    name = sibling(path);
    try {
      handle = await io.open(name, "wx", createMode);
      break;
    } catch (e) {
      if (e.code !== "EEXIST" || tries >= 7) throw e;
    }
  }
  let stage,
    committed = false;
  try {
    stage = staging(name);
    const created = await handle.stat();
    stage.expose(created, item.tmpfileCreated);
    await handle.writeFile(item.bytes);
    const changed = needsOwner(owner, created);
    if (changed) await handle.chown(owner.uid, owner.gid);
    if (
      typeof mode === "number" &&
      (changed || (created.mode & 0o7777) !== mode)
    )
      await handle.chmod(mode);
    if (item.flush) await handle.sync();
    const closing = handle;
    handle = undefined;
    await closing.close();
    if (item.tmpfileCreated) stage.verify(await io.lstat(name));
    await io.rename(name, path);
    committed = true;
  } finally {
    if (handle) await handle.close().catch(() => {});
    stage?.finish(committed);
  }
}

function sync(filename, data, options) {
  const item = request(filename, data, options);
  let path = item.file,
    info = fs.lstatSync(path, { throwIfNoEntry: false });
  if (info?.isSymbolicLink()) {
    path = fs.realpathSync(path);
    info = fs.statSync(path);
  }
  const { mode, owner, createMode } = settings(item, info);
  let name, fd;
  for (let tries = 0; ; tries++) {
    name = sibling(path);
    try {
      fd = fs.openSync(name, "wx", createMode);
      break;
    } catch (e) {
      if (e.code !== "EEXIST" || tries >= 7) throw e;
    }
  }
  let stage,
    committed = false;
  try {
    stage = staging(name);
    const created = fs.fstatSync(fd);
    stage.expose(created, item.tmpfileCreated);
    fs.writeFileSync(fd, item.bytes);
    const changed = needsOwner(owner, created);
    if (changed) fs.fchownSync(fd, owner.uid, owner.gid);
    if (
      typeof mode === "number" &&
      (changed || (created.mode & 0o7777) !== mode)
    )
      fs.fchmodSync(fd, mode);
    if (item.flush) fs.fsyncSync(fd);
    const closing = fd;
    fd = undefined;
    fs.closeSync(closing);
    if (item.tmpfileCreated) stage.verify(fs.lstatSync(name));
    fs.renameSync(name, path);
    committed = true;
  } finally {
    if (fd !== undefined)
      try {
        fs.closeSync(fd);
      } catch {}
    stage?.finish(committed);
  }
}

function enqueue(item) {
  const key = item.file;
  // Each successor waits for settlement, even if the previous rename failed.
  const previous = pending.get(key);
  const run = () => replace(item);
  const result = previous ? previous.then(run, run) : run();
  pending.set(key, result);
  function complete() {
    if (pending.get(key) === result) pending.delete(key);
  }
  result.then(complete, complete);
  return result;
}
async function write(filename, data, options, callback) {
  if (typeof options === "function") {
    callback = options;
    options = undefined;
  }
  try {
    await enqueue(request(filename, data, options));
  } catch (e) {
    if (callback) return callback(e);
    throw e;
  }
  if (callback) return callback(undefined);
}
write.sync = sync;
module.exports = write;
