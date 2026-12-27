"use strict";
const { unsigned } = require("vbuffer-crc32");
const { isUtf8 } = require("node:buffer");

// High half of the standard IBM PC character set for legacy ZIP names.
const legacy =
  "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ";
function decode(bytes, utf8) {
  if (utf8) {
    if (!isUtf8(bytes)) throw new Error("Invalid UTF-8 in ZIP metadata");
    return bytes.toString("utf8");
  }
  return bytes
    .toString("latin1")
    .replace(/[\x80-\xff]/g, (c) => legacy[c.charCodeAt(0) - 128]);
}
function validateFileName(name) {
  if (!name || name.includes("\0")) return "Invalid ZIP filename";
  if (name.includes("\\")) return "Backslash in ZIP filename";
  if (/^(?:\/|[a-z]:)/i.test(name)) return "Absolute ZIP filename";
  if (name.split("/").includes("..")) return "Parent directory in ZIP filename";
  return null;
}
function parseExtraFields(raw) {
  if (!Buffer.isBuffer(raw)) {
    if (!(raw instanceof Uint8Array))
      throw new TypeError("Expected ZIP extra field bytes");
    raw = Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength);
  }
  const fields = [];
  let at = 0;
  while (at < raw.length) {
    if (at + 4 > raw.length)
      throw new Error("Incomplete ZIP extra field header");
    const id = raw.readUInt16LE(at),
      length = raw.readUInt16LE(at + 2);
    at += 4;
    if (length > raw.length - at) throw new Error("Incomplete ZIP extra field");
    fields.push({ id, data: raw.subarray(at, at + length) });
    at += length;
  }
  return fields;
}
function fileName(flags, raw, fields, strict) {
  let text;
  for (const { id, data } of fields) {
    if (
      id === 0x7075 &&
      data.length > 5 &&
      data[0] === 1 &&
      data.readUInt32LE(1) === unsigned(raw)
    ) {
      text = decode(data.subarray(5), true);
      break;
    }
  }
  text ??= decode(raw, flags & 0x800);
  if (!strict) text = text.replaceAll("\\", "/");
  const issue = validateFileName(text);
  if (issue) throw new Error(issue);
  return text;
}
function u64(bytes, at) {
  if (at + 8 > bytes.length) throw new Error("Truncated ZIP64 value");
  const n = bytes.readUInt32LE(at + 4) * 4294967296 + bytes.readUInt32LE(at);
  if (!Number.isSafeInteger(n))
    throw new Error("ZIP64 position exceeds integer precision");
  return n;
}
const multi = "Multiple ZIP volumes are unsupported";
const max32 = 0xffffffff;

async function locate(source, decodeStrings) {
  // EOCD, its longest possible comment and a possible ZIP64 locator.
  const size = Math.min(65535 + 22 + 20, source.size);
  const start = source.size - size;
  const tail = await source.window(start, size);
  let pos = tail.length - 22;
  // A comment can contain signature bytes. Accept only a record whose
  // own comment ends at the end of the file.
  for (; pos >= 0; pos--) {
    if (
      tail[pos] === 80 &&
      tail.readUInt32LE(pos) === 0x06054b50 &&
      pos + 22 + tail.readUInt16LE(pos + 20) === size
    )
      break;
  }
  if (pos < 0) throw new Error("Missing ZIP end record");
  if (tail.readUInt32LE(pos + 4) !== 0) throw new Error(multi);
  let count = tail.readUInt16LE(pos + 10),
    length = tail.readUInt32LE(pos + 12),
    offset = tail.readUInt32LE(pos + 16);
  let bound = start + pos;
  const note = tail.subarray(pos + 22);
  const comment = decodeStrings ? decode(note, false) : note;
  if (pos >= 20 && tail.readUInt32LE(pos - 20) === 0x07064b50) {
    if (tail.readUInt32LE(pos - 16) !== 0 || tail.readUInt32LE(pos - 4) !== 1)
      throw new Error(multi);
    const address = u64(tail, pos - 12);
    if (address > bound - 20 - 56)
      throw new Error("Invalid ZIP64 directory location");
    const header = await source.window(address, 56);
    if (
      header.readUInt32LE() !== 0x06064b50 ||
      u64(header, 4) !== bound - 20 - address - 12
    )
      throw new Error("Invalid ZIP64 end record");
    if (header.readUInt32LE(16) || header.readUInt32LE(20))
      throw new Error(multi);
    count = u64(header, 32);
    if (count !== u64(header, 24)) throw new Error(multi);
    length = u64(header, 40);
    offset = u64(header, 48);
    bound = address;
  } else if (count !== tail.readUInt16LE(pos + 8)) throw new Error(multi);
  if (length > bound - offset || count > Math.floor(length / 46))
    throw new Error("Invalid ZIP directory bounds");
  return { count, offset, end: offset + length, comment };
}

class Entry {
  isEncrypted() {
    return Boolean(this.generalPurposeBitFlag & 1);
  }
  isCompressed() {
    return this.compressionMethod === 8;
  }
  canDecodeFileData() {
    return (
      !this.isEncrypted() &&
      (this.compressionMethod === 0 || this.isCompressed())
    );
  }
  getLastModDate() {
    const date = this.lastModFileDate,
      time = this.lastModFileTime;
    return new Date(
      1980 + (date >> 9),
      ((date >> 5) & 15) - 1,
      date & 31,
      time >> 11,
      (time >> 5) & 63,
      2 * (time & 31),
    );
  }
}
function readZip64(entry, disk) {
  const names = [
    "uncompressedSize",
    "compressedSize",
    "relativeOffsetOfLocalHeader",
  ];
  const extra = entry.extraFields.find((field) => field.id === 1)?.data;
  let i = 0;
  for (const name of names) {
    if (entry[name] !== max32) continue;
    if (!extra) throw new Error("Missing ZIP64 entry sizes");
    entry[name] = u64(extra, i);
    i += 8;
  }
  if (disk === 65535 && extra && i + 4 <= extra.length)
    disk = extra.readUInt32LE(i);
  if (disk !== 0) throw new Error(multi);
}

async function record(source, start, end, options) {
  if (end - start < 46) throw new Error("Truncated ZIP directory header");
  let bytes = await source.window(start, 46, end);
  if (bytes.readUInt32LE() !== 0x02014b50)
    throw new Error("Invalid ZIP directory header");
  const nameEnd = 46 + bytes.readUInt16LE(28);
  const extraEnd = nameEnd + bytes.readUInt16LE(30);
  const length = extraEnd + bytes.readUInt16LE(32);
  if (length > end - start) throw new Error("Truncated ZIP directory entry");
  if (bytes.length < length) bytes = await source.window(start, length, end);
  const entry = new Entry();
  entry.versionMadeBy = bytes.readUInt16LE(4);
  entry.versionNeededToExtract = bytes.readUInt16LE(6);
  entry.generalPurposeBitFlag = bytes.readUInt16LE(8);
  entry.compressionMethod = bytes.readUInt16LE(10);
  entry.lastModFileTime = bytes.readUInt16LE(12);
  entry.lastModFileDate = bytes.readUInt16LE(14);
  entry.crc32 = bytes.readUInt32LE(16);
  entry.compressedSize = bytes.readUInt32LE(20);
  entry.uncompressedSize = bytes.readUInt32LE(24);
  entry.internalFileAttributes = bytes.readUInt16LE(36);
  entry.externalFileAttributes = bytes.readUInt32LE(38);
  entry.relativeOffsetOfLocalHeader = bytes.readUInt32LE(42);
  entry.fileNameLength = nameEnd - 46;
  entry.extraFieldLength = extraEnd - nameEnd;
  entry.fileCommentLength = length - extraEnd;
  entry.fileNameRaw = bytes.subarray(46, nameEnd);
  entry.extraFieldRaw = bytes.subarray(nameEnd, extraEnd);
  entry.fileCommentRaw = bytes.subarray(extraEnd, length);
  entry.extraFields = parseExtraFields(entry.extraFieldRaw);
  readZip64(entry, bytes.readUInt16LE(34));
  if (entry.generalPurposeBitFlag & 0x40)
    throw new Error("Unsupported ZIP encryption");
  if (
    !entry.isEncrypted() &&
    entry.compressionMethod === 0 &&
    entry.compressedSize !== entry.uncompressedSize
  )
    throw new Error("Stored ZIP size mismatch");
  entry.fileName = options.decodeStrings
    ? fileName(
        entry.generalPurposeBitFlag,
        entry.fileNameRaw,
        entry.extraFields,
        options.strictFileNames,
      )
    : entry.fileNameRaw;
  entry.fileComment = options.decodeStrings
    ? decode(entry.fileCommentRaw, entry.generalPurposeBitFlag & 0x800)
    : entry.fileCommentRaw;
  entry.comment = entry.fileComment;
  return { entry, next: start + length };
}
module.exports = { Entry, record, locate, validateFileName, parseExtraFields };
