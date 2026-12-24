"use strict";
const path = require("node:path");

// Cache metadata, including ordinary misses. Recreate errors on demand so
// a cache of missing candidates never retains their exception stacks.
class CachedInputFileSystem {
  #entries = new Map();
  #fs;
  #duration;
  constructor(fileSystem, duration) {
    if (!Number.isFinite(duration) || duration < 0)
      throw new RangeError(
        "Expected a non-negative cache lifetime in milliseconds",
      );
    this.#fs = fileSystem;
    this.#duration = duration;
  }
  #read(op, file) {
    const key = op + file,
      now = performance.now();
    let entry = this.#entries.get(key);
    if (!entry || entry.until <= now) {
      try {
        const value =
          op === "stat"
            ? this.#fs.statSync(file)
            : op === "realpath"
              ? this.#fs.realpathSync(file)
              : JSON.parse(
                  this.#fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""),
                );
        entry = { file, value, until: now + this.#duration };
      } catch (e) {
        if (e.code !== "ENOENT" && e.code !== "ENOTDIR") throw e;
        entry = { file, missing: e.code, until: now + this.#duration };
      }
      if (this.#duration > 0) {
        if (this.#entries.size >= 8192 && !this.#entries.has(key))
          this.#entries.delete(this.#entries.keys().next().value);
        this.#entries.set(key, entry);
      }
    }
    return entry;
  }
  probe(file) {
    return this.#read("stat", file).value;
  }
  #required(op, file) {
    const e = this.#read(op, file);
    if (e.missing)
      throw Object.assign(new Error(e.missing + ": " + file), {
        path: file,
        code: e.missing,
      });
    return e.value;
  }
  statSync(file) {
    return this.#required("stat", file);
  }
  realpathSync(file) {
    return this.#required("realpath", file);
  }
  readJsonSync(file) {
    return this.#required("json", file);
  }
  readFileSync(...args) {
    return this.#fs.readFileSync(...args);
  }
  purge(changed) {
    if (changed == null) {
      this.#entries.clear();
      return;
    }
    const paths = Array.from(
      typeof changed === "string" ? [changed] : changed,
      (p) => path.resolve(p),
    );
    for (const [key, { file }] of this.#entries) {
      if (
        paths.some(
          (p) =>
            p === file ||
            file.startsWith(p + path.sep) ||
            p.startsWith(file + path.sep),
        )
      )
        this.#entries.delete(key);
    }
  }
}
module.exports = CachedInputFileSystem;
