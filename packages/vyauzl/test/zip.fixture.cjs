"use strict";
const { crc32, deflateRawSync } = require("node:zlib");

// Small independent fixture writer. Control the reported size/CRC to
// test stream failures without relying on an extractor to create inputs.
module.exports = function build(files, comment = "") {
  const records = [],
    directory = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name);
    const payload = Buffer.from(file.data ?? "");
    const encoded = file.compress ? deflateRawSync(payload) : payload;
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(file.flags ?? 0x800, 6);
    header.writeUInt16LE(file.compress ? 8 : 0, 8);
    header.writeUInt32LE(file.crc ?? crc32(payload), 14);
    header.writeUInt32LE(encoded.length, 18);
    header.writeUInt32LE(file.size ?? payload.length, 22);
    header.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50);
    central.writeUInt16LE(20, 4);
    header.copy(central, 6, 4, 30);
    central.writeUInt32LE(offset, 42);
    records.push(header, name, encoded);
    directory.push(central, name);
    offset += header.length + name.length + encoded.length;
  }
  const listing = Buffer.concat(directory),
    note = Buffer.from(comment);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(listing.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(note.length, 20);
  return Buffer.concat([...records, listing, end, note]);
};
