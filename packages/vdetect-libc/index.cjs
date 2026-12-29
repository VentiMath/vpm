"use strict";
const fs = require("node:fs");
const {
  GLIBC,
  MUSL,
  executable,
  report,
  systemFile,
  parseVersion,
} = require("./probe.cjs");
const linux = process.platform === "linux";
const limit = 16 * 1024,
  exe = "/proc/self/exe",
  ldd = "/usr/bin/ldd";
let known = linux ? undefined : null,
  number,
  looking,
  reading;
// Most interpreter names fit alongside the headers in the first 2 KiB.
// Only expand the prefix if this window was full and inconclusive.
function probe(file, b, size) {
  const bytes = size === b.length ? b : b.subarray(0, size);
  return file === exe
    ? executable(bytes)
    : systemFile(bytes.toString("latin1"));
}
function probeSync(file) {
  let fd;
  try {
    fd = fs.openSync(file, "r");
    const b = Buffer.allocUnsafe(file === exe ? 2048 : limit);
    const size = fs.readSync(fd, b, 0, b.length, 0);
    const result = probe(file, b, size);
    if (result || size < b.length || size === limit) return result;
    const full = Buffer.allocUnsafe(limit);
    full.set(b);
    return probe(
      file,
      full,
      size + fs.readSync(fd, full, size, limit - size, size),
    );
  } catch {
    return null;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}
async function probeAsync(file) {
  let fd;
  try {
    fd = await fs.promises.open(file, "r");
    const b = Buffer.allocUnsafe(file === exe ? 2048 : limit);
    const { bytesRead: size } = await fd.read(b, 0, b.length, 0);
    const result = probe(file, b, size);
    if (result || size < b.length || size === limit) return result;
    const full = Buffer.allocUnsafe(limit);
    full.set(b);
    return probe(
      file,
      full,
      size + (await fd.read(full, size, limit - size, size)).bytesRead,
    );
  } catch {
    return null;
  } finally {
    if (fd) await fd.close();
  }
}
function reported() {
  const info = report();
  if (info?.version && info.family === (known ?? info.family))
    number = info.version;
  return info?.family;
}
function familySync() {
  if (known === undefined)
    known = probeSync(exe) || reported() || probeSync(ldd);
  return known;
}
async function detect() {
  const result =
    (await probeAsync(exe)) || reported() || (await probeAsync(ldd));
  // A synchronous lookup can finish while the read is outstanding.
  if (known === undefined) known = result;
  return known;
}
function family() {
  if (known !== undefined) return Promise.resolve(known);
  return (looking ??= detect());
}
function isNonGlibcLinuxSync() {
  return linux && familySync() !== GLIBC;
}
async function isNonGlibcLinux() {
  return linux && (await family()) !== GLIBC;
}

// Native module selection ends above. Only explicit version requests may
// invoke the system ldd, whose musl implementation writes to stderr.
const options = {
  timeout: 1000,
  maxBuffer: 65536,
  encoding: "utf8",
  env: { LC_ALL: "C", PATH: "/usr/bin:/bin" },
};
function needsVersion() {
  if (!known) return false;
  if (number === undefined && known === GLIBC) reported();
  return number === undefined;
}
function versionSync() {
  familySync();
  if (needsVersion()) {
    const { spawnSync } = require("node:child_process");
    const { stdout, stderr } = spawnSync(ldd, ["--version"], options);
    number = parseVersion((stdout || "") + "\n" + (stderr || ""), known);
  }
  return number ?? null;
}
async function version() {
  await family();
  if (!needsVersion()) return number ?? null;
  return (reading ??= new Promise((resolve) => {
    require("node:child_process").execFile(
      ldd,
      ["--version"],
      options,
      (_error, out, err) => {
        if (number === undefined)
          number = parseVersion(out + "\n" + err, known);
        resolve(number);
      },
    );
  }));
}
module.exports = {
  GLIBC,
  MUSL,
  family,
  familySync,
  isNonGlibcLinux,
  isNonGlibcLinuxSync,
  version,
  versionSync,
};
