"use strict";
const path = require("node:path"),
  fs = require("node:fs");
const { randomUUID } = require("node:crypto");
const blocked = new Set(["node_modules", ".git", ".hg", ".svn"]);
function error(code, message) {
  throw Object.assign(new Error(message), { code });
}
function checkPath(root, file, allowRoot = false) {
  if (typeof file !== "string" || !file.trim() || file.includes("\0"))
    error("ERR_PATH", "A nonempty project path is required");
  const dest = path.resolve(root, file),
    rel = path.relative(root, dest);
  if (allowRoot && !rel) return dest;
  const parts = rel.split(path.sep);
  if (
    !rel ||
    parts[0] === ".." ||
    path.isAbsolute(rel) ||
    parts.some((k) => blocked.has(k.toLowerCase()))
  )
    error("ERR_PATH", "Outside writable project files: " + file);
  let here = root;
  for (const part of parts) {
    here = path.join(here, part);
    const s = fs.lstatSync(here, { throwIfNoEntry: false });
    if (s?.isSymbolicLink() || (s && !s.isFile() && !s.isDirectory()))
      error("ERR_PATH", "Refuse links and special files: " + rel);
  }
  return dest;
}
function read(root, file) {
  const dest = checkPath(root, file);
  const b = fs.readFileSync(dest);
  const source = b.toString("utf8");
  if (!Buffer.from(source).equals(b) || source.includes("\0"))
    error("ERR_INPUT", "Expected UTF-8 source: " + file);
  return source;
}
const exists = (f) => fs.lstatSync(f, { throwIfNoEntry: false });
function plan(root, file, text, replace = false) {
  const dest = checkPath(root, file),
    s = exists(dest);
  if (s && !s.isFile()) error("ERR_PATH", "Not a file: " + file);
  if (s && !replace) error("ERR_FILE_EXISTS", "Already exists: " + file);
  return {
    file: path.relative(root, dest),
    text,
    before: s ? read(root, dest) : null,
  };
}
// Preflight the whole batch, then publish complete files on the same volume.
// Never truncate an existing target in place. Save its inode for rollback.
function commit(root, entries) {
  const names = new Set(),
    work = [];
  function preflight(e) {
    const dest = checkPath(root, e.file),
      s = exists(dest);
    if ((s ? read(root, dest) : null) !== e.before)
      error("ERR_CONFLICT", "File changed while preparing: " + e.file);
    return { dest, mode: s?.mode };
  }
  for (const e of entries) {
    const { dest, mode } = preflight(e);
    const key = dest.toLowerCase();
    if (names.has(key)) error("ERR_CONFLICT", "Overlapping output: " + e.file);
    names.add(key);
    if (e.text !== e.before) work.push({ e, dest, mode });
  }
  const created = [];
  try {
    for (const item of work) {
      const dir = path.dirname(item.dest);
      const first = fs.mkdirSync(dir, { recursive: true });
      if (first)
        for (let d = dir; d.length >= first.length; d = path.dirname(d))
          created.push(d);
      preflight(item.e);
      const temp = path.join(dir, ".vastryxdesign-cli-" + randomUUID());
      const fd = fs.openSync(temp, "wx", item.mode ?? 0o644);
      item.temp = temp;
      try {
        fs.writeFileSync(fd, item.e.text);
        if (item.mode !== undefined) fs.fchmodSync(fd, item.mode & 0o777);
      } finally {
        fs.closeSync(fd);
      }
    }
    for (const item of work) {
      const { e, dest, temp } = item;
      preflight(e);
      if (e.before === null) fs.linkSync(temp, dest);
      else {
        fs.linkSync(dest, temp + ".old");
        item.backup = temp + ".old";
        fs.renameSync(temp, dest);
      }
      item.written = true;
    }
  } catch (cause) {
    const failures = [];
    for (const { written, dest, backup, temp } of work.toReversed()) {
      try {
        if (written) {
          if (backup) fs.renameSync(backup, dest);
          else fs.unlinkSync(dest);
        } else if (backup) fs.unlinkSync(backup);
        if (temp) fs.rmSync(temp, { force: true });
      } catch (err) {
        failures.push(err);
      }
    }
    for (const d of created)
      try {
        fs.rmdirSync(d);
      } catch {}
    if (failures.length)
      throw new AggregateError(
        [cause, ...failures],
        "Rollback incomplete. Inspect backup files before retrying.",
      );
    throw cause;
  }
  for (const { temp, backup } of work) {
    if (backup) fs.unlinkSync(backup);
    else fs.unlinkSync(temp);
  }
  return work.map((x) => x.e.file);
}
function project(cwd) {
  let dir = path.resolve(cwd || process.cwd());
  while (!exists(path.join(dir, "package.json"))) {
    const parent = path.dirname(dir);
    if (parent === dir)
      error("ERR_PROJECT", "Run from a project with package.json");
    dir = parent;
  }
  return dir;
}
module.exports = {
  checkPath,
  read,
  plan,
  commit,
  error,
  project,
  blocked,
  exists,
};
