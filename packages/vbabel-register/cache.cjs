"use strict";
const fs = require("node:fs");
const { dirname, join, resolve } = require("node:path");
const { homedir, tmpdir } = require("node:os");
const { hash: digest, randomUUID } = require("node:crypto");
const find = require("vfind-cache-dir");

function configKey(options) {
  try {
    // Function source and plugin options are stable across this registration.
    // Hash them once instead of serializing the same strings on every hit.
    const text = JSON.stringify(options, (_, item) => {
      if (typeof item === "function")
        return { function: Function.prototype.toString.call(item) };
      if (item instanceof RegExp)
        return { pattern: item.source, flags: item.flags };
      return item;
    });
    return digest("sha256", text);
  } catch {
    return null;
  }
}
function filename(core) {
  if (process.env.BABEL_CACHE_PATH)
    return resolve(process.env.BABEL_CACHE_PATH);
  const dir = find({ name: "@babel/register" }) || homedir() || tmpdir();
  return join(
    dir,
    ".vbabel." +
      core.version +
      "." +
      encodeURIComponent(core.getEnv()) +
      ".json",
  );
}

const maxBytes = 32 * 1024 * 1024;
function openCache(core, options) {
  const signature = configKey(options);
  if (!signature) return;
  let file;
  try {
    file = filename(core);
  } catch {
    return;
  }
  const entries = new Map();
  try {
    const info = fs.statSync(file, { throwIfNoEntry: false });
    if (info?.isFile() && info.size <= maxBytes) {
      const stored = JSON.parse(fs.readFileSync(file, "utf8"));
      if (stored?.vpm === 1 && Array.isArray(stored.files)) {
        for (const [name, entry] of stored.files.slice(-256)) {
          if (typeof name === "string" && typeof entry?.code === "string")
            entries.set(name, entry);
        }
      }
    }
  } catch {
    entries.clear();
  }
  let dirty = false;
  function flush() {
    if (!dirty) return;
    process.removeListener("exit", flush);
    dirty = false;
    let temporary;
    try {
      const data = JSON.stringify({ vpm: 1, files: [...entries] });
      if (Buffer.byteLength(data) > maxBytes) return;
      fs.mkdirSync(dirname(file), { recursive: true });
      temporary = file + "." + randomUUID() + ".tmp";
      fs.writeFileSync(temporary, data, { flag: "wx", mode: 0o600 });
      fs.renameSync(temporary, file);
    } catch {
      if (temporary)
        try {
          fs.unlinkSync(temporary);
        } catch {}
      // A read-only project must still compile.
    }
  }
  return {
    flush,
    transform(source, resolved, compile) {
      let hash;
      try {
        // Equal mtimes do not imply equal input. The worker can rewrite a
        // module or hand us different text for the same path.
        const key = JSON.stringify([
          core.version,
          core.getEnv(),
          signature,
          resolved,
        ]);
        hash = digest("sha256", key + source);
      } catch {
        return compile();
      }
      const name = resolved.filename;
      const entry = entries.get(name);
      if (entry?.hash === hash) return entry;
      const result = compile();
      if (result) {
        entries.delete(name);
        if (entries.size >= 256) entries.delete(entries.keys().next().value);
        entries.set(name, { hash, code: result.code, map: result.map });
        if (!dirty) process.once("exit", flush);
        dirty = true;
      }
      return result;
    },
  };
}
module.exports = openCache;
