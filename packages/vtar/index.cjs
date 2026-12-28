"use strict";
const fs = require("node:fs/promises");
const path = require("node:path");
const { gunzipSync } = require("node:zlib");
const { randomUUID } = require("node:crypto");

const block = 512,
  limit = 32 * 1024 * 1024;
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

function fail(reason) {
  throw new Error("vtar: " + reason);
}
function field(header, start, width) {
  const bytes = header.subarray(start, start + width);
  const end = bytes.indexOf(0);
  if (end >= 0 && bytes.subarray(end).some(Boolean))
    fail("data after field terminator");
  return utf8.decode(end < 0 ? bytes : bytes.subarray(0, end));
}
function octal(h, at, count) {
  const digits = field(h, at, count).trim();
  if (!/^[0-7]+$/.test(digits)) fail("invalid octal field");
  return Number.parseInt(digits, 8);
}
function partsOf(name, dir) {
  if (dir) name = name.replace(/\/$/, "");
  name = name.replace(/^\.\//, "");
  const parts = name.split("/");
  if (parts.length > 32) fail("too many path components");
  for (const part of parts) {
    if (
      !part ||
      /[. ]$|[\\:*?"<>|\x00-\x1f]/.test(part) ||
      /^(con|aux|prn|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(part)
    )
      fail("unsafe path");
  }
  return parts;
}

// Build a manifest in archive order. Implicit parents can be declared later.
function manifest(data) {
  if (data.length % block) fail("truncated block");
  const tree = new Map();
  let entries = 0;
  for (let offset = 0; offset < data.length; ) {
    const h = data.subarray(offset, offset + block);
    if (!h.some(Boolean)) {
      if (
        data.length - offset < 2 * block ||
        data.subarray(offset).some(Boolean)
      )
        fail("invalid end of archive");
      return Array.from(tree.values());
    }
    if (++entries > 4096) fail("entry limit");
    let sum = 8 * 32;
    for (let i = 0; i < block; i++) if (i < 148 || i >= 156) sum += h[i];
    const checksum = h.toString("latin1", 148, 156);
    if (
      !/^ *[0-7]+[ \0]*$/.test(checksum) ||
      sum !== Number.parseInt(checksum, 8)
    )
      fail("bad header checksum");
    if (field(h, 257, 6) !== "ustar" || field(h, 263, 2) !== "00")
      fail("expected USTAR");
    const dir = h[156] === 53;
    if (!dir && h[156] !== 48 && h[156] !== 0) fail("unsupported entry type");
    // Node tar writers can use the tail of the USTAR prefix for access and change times.
    const prefix = field(h, 345, h[475] === 0 ? 130 : 155);
    const parts = partsOf((prefix ? prefix + "/" : "") + field(h, 0, 100), dir);
    const size = octal(h, 124, 12),
      mode = octal(h, 100, 8) & 0o777,
      mtime = octal(h, 136, 12);
    offset += block;
    if ((dir && size !== 0) || size > data.length - offset)
      fail("invalid entry size");
    let relative = "";
    for (let i = 0; i < parts.length; i++) {
      const last = i === parts.length - 1,
        directory = !last || dir;
      relative += (i ? path.sep : "") + parts[i];
      const key = relative.normalize("NFC").toLowerCase();
      const prior = tree.get(key);
      if (
        prior &&
        (prior.name !== relative ||
          !prior.directory ||
          !directory ||
          (last && prior.explicit))
      )
        fail("conflicting paths");
      if (!prior || last)
        tree.set(key, {
          name: relative,
          directory,
          explicit: last,
          mode,
          mtime,
          bytes: directory ? undefined : data.subarray(offset, offset + size),
        });
      if (tree.size > 8192) fail("path limit");
    }
    offset += Math.ceil(size / block) * block;
  }
  fail("missing end of archive");
}

async function read(file) {
  const handle = await fs.open(file, "r");
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > limit)
      fail("expected regular input no larger than 32 MiB");
    const raw = Buffer.allocUnsafe(stat.size);
    for (let i = 0; i < raw.length; ) {
      const { bytesRead } = await handle.read(raw, i, raw.length - i, i);
      if (!bytesRead) fail("truncated input");
      i += bytesRead;
    }
    return raw[0] === 31 && raw[1] === 139
      ? gunzipSync(raw, { maxOutputLength: limit })
      : raw;
  } finally {
    await handle.close();
  }
}

async function replace(entry) {
  const temp = path.join(path.dirname(entry.target), ".vtar-" + randomUUID());
  const handle = await fs.open(temp, "wx", entry.mode);
  try {
    try {
      await handle.writeFile(entry.bytes);
      await handle.utimes(new Date(), entry.mtime);
    } finally {
      await handle.close();
    }
    await fs.rename(temp, entry.target);
  } catch (err) {
    await fs.unlink(temp).catch(() => {});
    throw err;
  }
}

// Wait for all outstanding writes before returning even if one path failed.
async function batches(entries, visit) {
  for (let i = 0; i < entries.length; i += 8) {
    const results = await Promise.allSettled(
      entries.slice(i, i + 8).map(visit),
    );
    const failure = results.find((r) => r.status === "rejected");
    if (failure) throw failure.reason;
  }
}
async function extract(options) {
  if (
    !options ||
    typeof options.file !== "string" ||
    !options.file ||
    typeof options.cwd !== "string" ||
    !options.cwd ||
    Object.keys(options).some((k) => k !== "file" && k !== "cwd")
  )
    throw new TypeError("vtar expects {file, cwd}");
  const root = path.resolve(options.cwd);
  if (!(await fs.lstat(root)).isDirectory()) fail("expected a directory");
  const entries = manifest(await read(options.file));
  const missing = new Set(),
    files = [];
  for (const entry of entries) {
    entry.target = path.join(root, entry.name);
    if (!entry.directory) files.push(entry);
    if (missing.has(path.dirname(entry.target))) {
      if (entry.directory) missing.add(entry.target);
      continue;
    }
    // Check parents before inspecting children. Never traverse a destination link.
    if (entry.directory) {
      try {
        if (!(await fs.lstat(entry.target)).isDirectory())
          fail("unsafe destination directory");
      } catch (e) {
        if (e.code !== "ENOENT") throw e;
        missing.add(entry.target);
      }
    }
  }
  await batches(files, async ({ target }) => {
    if (missing.has(path.dirname(target))) return;
    try {
      if (!(await fs.lstat(target)).isFile()) fail("unsafe destination file");
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
  });
  for (const dir of missing) await fs.mkdir(dir);
  await batches(files, replace);
}
module.exports = { extract, x: extract };
