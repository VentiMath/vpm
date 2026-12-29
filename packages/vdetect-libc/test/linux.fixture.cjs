"use strict";
const path = require("node:path"),
  fs = require("node:fs"),
  vm = require("node:vm"),
  { createRequire } = require("node:module");
// A minimal ELF file with an optional PT_INTERP, not a runnable program.
function image(name, wide = true, le = true) {
  const size = wide ? 64 : 52,
    stride = wide ? 56 : 32,
    start = size + stride,
    bytes = Buffer.alloc(384);
  bytes.set([127, 69, 76, 70, wide ? 2 : 1, le ? 1 : 2, 1]);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  view.setUint16(16, 3, le);
  view.setUint16(18, !wide ? 40 : name?.includes("aarch64") ? 183 : 62, le);
  view.setUint32(20, 1, le);
  const offset = (at, n) =>
    wide ? view.setBigUint64(at, BigInt(n), le) : view.setUint32(at, n, le);
  offset(wide ? 32 : 28, size);
  view.setUint16(wide ? 52 : 40, size, le);
  view.setUint16(wide ? 54 : 42, stride, le);
  view.setUint16(wide ? 56 : 44, 1, le);
  if (name) {
    view.setUint32(size, 3, le);
    offset(size + (wide ? 8 : 4), start);
    offset(size + (wide ? 32 : 16), name.length + 1);
    bytes.write(name, start);
  }
  return bytes;
}
const glibc = "/lib64/ld-linux-x86-64.so.2",
  musl = "/lib/ld-musl-x86_64.so.1";
// Inject a small local OS into unmodified CommonJS modules. Compile outside
// the timing loop. No process globals or require caches are patched.
const compiled = new Map();
function load(filename, environment, cache = new Map()) {
  if (cache.has(filename)) return cache.get(filename).exports;
  if (!compiled.has(filename)) {
    const text = fs.readFileSync(filename, "utf8");
    compiled.set(
      filename,
      vm.runInThisContext(
        "(function(exports,require,module,process,Buffer){" + text + "\n})",
        { filename },
      ),
    );
  }
  const m = { exports: {} },
    real = createRequire(filename);
  cache.set(filename, m);
  function local(id) {
    if (id.startsWith(".")) return load(real.resolve(id), environment, cache);
    const key = id.replace(/^node:/, "");
    if (key === "process") return environment.process;
    if (key === "fs") return environment.fs;
    if (key === "fs/promises") return environment.fs.promises;
    if (key === "child_process") return environment.commands;
    if (environment.external) return environment.external(id, real);
    throw Error("Unexpected dependency " + id);
  }
  compiled.get(filename)(m.exports, local, m, environment.process, Buffer);
  return m.exports;
}
function linux({
  exe = image(glibc),
  tool = "",
  report = {},
  version = "",
  platform = "linux",
  arch = "x64",
} = {}) {
  const stats = { exe: 0, tool: 0, max: 0, closed: 0, report: 0, commands: 0 };
  function openSync(file) {
    const key = file === "/proc/self/exe" ? "exe" : "tool";
    stats[key]++;
    const bytes = key === "exe" ? exe : tool;
    if (!bytes) throw Error("Unavailable file");
    return typeof bytes === "string" ? Buffer.from(bytes) : bytes;
  }
  function readSync(fd, data, offset = 0, len = data.length, position = 0) {
    stats.max = Math.max(stats.max, len);
    return fd.copy(data, offset, position, position + len);
  }
  function closeSync() {
    stats.closed++;
  }
  const system = {
    close(fd, cb) {
      closeSync(fd);
      cb?.(null);
    },
    openSync,
    readSync,
    closeSync,
    readFileSync: openSync,
    promises: {
      async open(file) {
        const fd = openSync(file);
        return {
          async read(...args) {
            return { bytesRead: readSync(fd, ...args) };
          },
          async close() {
            closeSync();
          },
        };
      },
    },
  };
  function spawnSync(file, args, options) {
    if (
      file !== "/usr/bin/ldd" ||
      args.length !== 1 ||
      args[0] !== "--version" ||
      !options.timeout ||
      options.shell
    )
      throw Error("Unexpected version invocation");
    stats.commands++;
    return { stdout: "", stderr: version };
  }
  const commands = {
    spawnSync,
    execFile(file, args, opts, done) {
      const r = spawnSync(file, args, opts);
      done(null, r.stdout, r.stderr);
    },
  };
  return {
    stats,
    fs: system,
    commands,
    process: {
      platform,
      arch,
      env: {},
      report: {
        getReport() {
          stats.report++;
          return report;
        },
      },
    },
  };
}
// For isolated first-lookups, hold the helper modules and the compiled
// factory fixed. Reinitialize only the exported detector and its cache.
function factory(filename, env) {
  load(filename, env);
  const fn = compiled.get(filename),
    resolve = createRequire(filename),
    deps = new Map();
  function local(id) {
    if (!deps.has(id)) {
      if (id.startsWith(".")) deps.set(id, load(resolve.resolve(id), env));
      else {
        const key = id.replace(/^node:/, "");
        if (key === "fs") deps.set(id, env.fs);
        else if (key === "child_process") deps.set(id, env.commands);
        else if (key === "process") deps.set(id, env.process);
        else throw Error("Unmapped dependency " + id);
      }
    }
    return deps.get(id);
  }
  return () => {
    const m = { exports: {} };
    fn(m.exports, local, m, env.process, Buffer);
    return m.exports;
  };
}
module.exports = { factory, image, glibc, musl, linux, load };
