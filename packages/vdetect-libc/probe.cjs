"use strict";
const GLIBC = "glibc",
  MUSL = "musl";
function loader(path) {
  const name = path.slice(path.lastIndexOf("/") + 1);
  if (/^ld-musl-[\w.-]+\.so\.1$/.test(name)) return MUSL;
  if (/^(?:ld-linux[\w.-]*|ld64|ld-\d+\.\d+)\.so(?:\.\d+)?$/.test(name))
    return GLIBC;
  return null;
}
// Read only PT_INTERP, never a filename from the executable's data strings.
// This buffer is a bounded prefix. A table or path outside it is inconclusive.
function executable(bytes) {
  if (bytes.length < 52 || bytes.readUInt32BE(0) !== 0x7f454c46) return null;
  const wide = bytes[4] === 2,
    le = bytes[5] === 1;
  if (
    (!wide && bytes[4] !== 1) ||
    (!le && bytes[5] !== 2) ||
    (wide && bytes.length < 64)
  )
    return null;
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  function offset(at) {
    if (!wide) return data.getUint32(at, le);
    if (data.getUint32(at + (le ? 4 : 0), le)) return Infinity;
    return data.getUint32(at + (le ? 0 : 4), le);
  }
  const table = offset(wide ? 32 : 28),
    stride = data.getUint16(wide ? 54 : 42, le),
    count = data.getUint16(wide ? 56 : 44, le);
  if (
    table < (wide ? 64 : 52) ||
    stride < (wide ? 56 : 32) ||
    table + stride * count > bytes.length
  )
    return null;
  for (let i = 0; i < count; i++) {
    const pos = table + stride * i;
    if (data.getUint32(pos, le) !== 3) continue;
    const start = offset(pos + (wide ? 8 : 4)),
      length = offset(pos + (wide ? 32 : 16));
    if (
      length < 2 ||
      start + length > bytes.length ||
      bytes[start] !== 47 ||
      bytes[start + length - 1] !== 0
    )
      return null;
    const path = bytes.toString("latin1", start, start + length - 1);
    return path.includes("\0") ? null : loader(path);
  }
  return null;
}
function report() {
  try {
    const info = process.report?.getReport?.();
    const version = info?.header?.glibcVersionRuntime;
    if (version) return { family: GLIBC, version };
    for (const name of info?.sharedObjects || []) {
      const family = loader(name);
      if (family) return { family };
    }
  } catch {}
  return null;
}
function systemFile(text) {
  if (/musl libc|ld-musl-/.test(text)) return MUSL;
  if (/GNU C Library|GLIBC|GNU libc/.test(text)) return GLIBC;
  return null;
}
function parseVersion(text, family) {
  if (family === MUSL)
    return /\bVersion\s+(\d+\.\d+(?:\.\d+)?)/i.exec(text)?.[1] ?? null;
  if (family === GLIBC)
    return (
      /^(?:ldd[^\r\n]*\)|glibc)\s+(\d+\.\d+(?:\.\d+)?)/im.exec(text)?.[1] ??
      null
    );
  return null;
}
module.exports = { GLIBC, MUSL, executable, report, systemFile, parseVersion };
