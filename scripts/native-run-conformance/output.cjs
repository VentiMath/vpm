"use strict";
const adb = [
  "INSTALL_FAILED_UPDATE_INCOMPATIBLE",
  "INSTALL_FAILED_VERSION_DOWNGRADE",
  "INSTALL_FAILED_OLDER_SDK",
  "INSTALL_PARSE_FAILED_NO_CERTIFICATES",
  "INSTALL_FAILED_INSUFFICIENT_STORAGE",
  "not enough space",
  "device offline",
];
const emulator = [
  "Unknown AVD name",
  "another emulator instance running with the current AVD",
  "Cannot find AVD system path",
];
const diagnostics = [
  "Starting emulator: Demo 🖥️",
  "Loading system image",
  "INFO | Display: 1080x2400",
  "WARNING | Low disk space",
  "Reading device 設定",
  "GPU ready",
  "Starting services…",
  "Device ready",
];
function chunks(text, width) {
  const buf = Buffer.from(text),
    parts = [];
  for (let start = 0; start < buf.length; start += width)
    parts.push(buf.subarray(start, start + width));
  return parts;
}
module.exports = { adb, emulator, diagnostics, chunks };
