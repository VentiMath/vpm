"use strict";
const fs = require("node:fs");
const path = require("node:path");

const width = 16;
const getEntries = Object.freeze({ withFileTypes: true });

function withSeparator(value) {
  return value.endsWith(path.sep) ? value : value + path.sep;
}

// A directory keeps its display name and physical ancestry separate. The
// former is what tinyglobby filters, the latter prevents following a link
// back up the same branch without discarding a sibling alias.
class Walk {
  constructor(root, options) {
    this.o = options;
    this.output = [];
    this.pending = [];
    this.root = options.resolvePaths
      ? path.resolve(root)
      : path.normalize(root);
    const base =
      this.root === "." || this.root === "." + path.sep
        ? ""
        : withSeparator(this.root);
    const dir = {
      base,
      relative: "",
      depth: 0,
      parent: null,
      physical: undefined,
    };
    if (options.includeDirs)
      this.emit(options.relativePaths ? "." : base || ".", true);
    if (!(options.maxDepth < 0)) {
      this.pending.push({ op: "readdir", file: base || ".", dir });
      if (
        options.resolveSymlinks &&
        options.useRealPaths &&
        !options.excludeSymlinks
      )
        this.pending.push({ op: "realpath", file: base || ".", root: dir });
    }
  }
  stopped() {
    return (
      this.o.signal?.aborted ||
      (this.o.maxFiles > 0 && this.output.length >= this.o.maxFiles)
    );
  }
  format(value) {
    const sep = this.o.pathSeparator;
    return sep && sep !== path.sep ? value.replaceAll(path.sep, sep) : value;
  }
  emit(value, isDir) {
    const out = this.format(value);
    for (const test of this.o.filters) if (!test(out, isDir)) return;
    this.output.push(out);
  }
  file(dir, name, real) {
    const o = this.o;
    if (o.excludeFiles) return;
    if (real && o.useRealPaths)
      return this.emit(
        o.relativePaths
          ? path.relative(this.root, real)
          : o.includeBasePath
            ? real
            : path.basename(real),
        false,
      );
    this.emit(
      o.relativePaths
        ? dir.relative + name
        : o.includeBasePath
          ? dir.base + name
          : name,
      false,
    );
  }
  descend(parent, name, target) {
    const o = this.o;
    const physical =
      target ||
      (parent.physical ? withSeparator(parent.physical) + name : undefined);
    if (target) {
      for (let p = parent; p; p = p.parent) {
        // Before the first link the chain is relative to the canonical root.
        // Past a link the physical prefix changes to its resolved target.
        if ((p.physical ?? path.resolve(this.canonical, p.relative)) === target)
          return;
      }
      if (o.useRealPaths && this.seen.has(target)) return;
    }
    const useTarget = target && o.useRealPaths;
    const base = useTarget
      ? withSeparator(target)
      : parent.base + name + path.sep;
    if (
      o.exclude?.(useTarget ? path.basename(target) : name, this.format(base))
    )
      return;
    const relative = useTarget
      ? withSeparator(path.relative(this.root, target))
      : parent.relative + name + path.sep;
    if (o.includeDirs && !target)
      this.emit(o.relativePaths ? relative : base, true);
    if (parent.depth >= o.maxDepth || this.stopped()) return;
    if (this.seen) this.seen.add(physical);
    return {
      op: "readdir",
      file: base,
      dir: { parent, physical, relative, base, depth: parent.depth + 1 },
    };
  }
  // A partial directory listing stays on the stack while the driver
  // obtains more data. No recursion and no promise per regular file.
  next() {
    if (this.waitingForRoot) return;
    const o = this.o,
      stack = this.pending;
    while (stack.length && !this.stopped()) {
      const frame = stack[stack.length - 1];
      if (frame.op) return stack.pop();
      if (frame.index === frame.entries.length) {
        stack.pop();
        continue;
      }
      const entry = frame.entries[frame.index++],
        dir = frame.dir,
        name = entry.name;
      if (entry.isDirectory()) {
        const job = this.descend(dir, name);
        if (job) return job;
      } else if (entry.isSymbolicLink()) {
        if (o.excludeSymlinks) continue;
        if (o.resolveSymlinks) {
          // Most projects never follow a link. Defer the root lookup until
          // an entry requires it, then retry that same entry once it settles.
          if (!this.canonical) {
            frame.index--;
            this.waitingForRoot = true;
            return { op: "realpath", file: this.root, root: true };
          }
          return { op: "realpath", file: dir.base + name, dir, name };
        }
        this.file(dir, name);
      } else if (entry.isFile()) this.file(dir, name);
    }
  }
  accept(job, result) {
    if (this.stopped()) return;
    if (job.root) {
      // A failed root lookup in a partial virtual filesystem can still
      // leave a readable directory. Use its logical path in that case.
      this.waitingForRoot = false;
      this.canonical = path.resolve(result || this.root);
      if (this.o.useRealPaths) {
        job.root.physical = this.canonical;
        this.seen = new Set([this.canonical]);
      }
      return;
    }
    if (!result) return;
    if (job.op === "readdir") {
      this.pending.push({ dir: job.dir, entries: result, index: 0 });
    } else if (job.op === "realpath") {
      this.pending.push({
        op: "stat",
        file: result,
        dir: job.dir,
        name: job.name,
      });
    } else if (result.isDirectory()) {
      const child = this.descend(job.dir, job.name, job.file);
      if (child) this.pending.push(child);
    } else if (result.isFile()) this.file(job.dir, job.name, job.file);
  }
}

function sync(root, o) {
  const walk = new Walk(root, o);
  for (let job; (job = walk.next()); ) {
    const method = job.op + "Sync",
      io = o.fs?.[method] ? o.fs : fs;
    let value;
    try {
      value =
        job.op === "readdir"
          ? io.readdirSync(job.file, getEntries)
          : io[method](job.file);
    } catch (e) {
      if (o.suppressErrors === false) throw e;
    }
    walk.accept(job, value);
  }
  return walk.output;
}

function request(o, job) {
  const io = o.fs?.[job.op] ? o.fs : fs;
  return new Promise((resolve, reject) => {
    const finish = (err, data) => (err ? reject(err) : resolve(data));
    if (job.op === "readdir") io.readdir(job.file, getEntries, finish);
    else io[job.op](job.file, finish);
  });
}

async function asynchronous(root, o) {
  const walk = new Walk(root, o);
  return new Promise((resolve, reject) => {
    let active = 0,
      failed = false;
    function pump() {
      if (failed) return;
      try {
        // Limit outstanding operations independently of tree size.
        while (active < width) {
          const job = walk.next();
          if (!job) break;
          active++;
          request(o, job).then(
            (data) => done(job, data),
            (error) =>
              o.suppressErrors === false ? fail(error) : done(job, undefined),
          );
          if (job.root) break;
        }
        if (!active) resolve(walk.output);
      } catch (e) {
        fail(e);
      }
    }
    function fail(e) {
      failed = true;
      reject(e);
    }
    function done(job, data) {
      if (failed) return;
      active--;
      try {
        walk.accept(job, data);
      } catch (e) {
        fail(e);
        return;
      }
      pump();
    }
    pump();
  });
}

module.exports = { sync, asynchronous };
