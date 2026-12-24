"use strict";
const { flags, depth } = require("./detect.cjs");
const options = flags(process.argv);
function consoleDepth() {
  if (process.platform !== "win32") return 0;
  const [major, , build] = require("node:os").release().split(".").map(Number);
  if (major < 10 || build < 10586) return 1;
  return build >= 14931 ? 3 : 2;
}
const windows = consoleDepth();
function supportsColor(stream, settings) {
  const level = depth(
    stream == null || !!stream.isTTY,
    process.env,
    settings?.sniffFlags === false ? undefined : options,
    windows,
  );
  return level
    ? { level, hasBasic: true, has256: level >= 2, has16m: level === 3 }
    : false;
}
const tty = require("node:tty");
const stdout = supportsColor({ isTTY: tty.isatty(1) });
const stderr = supportsColor({ isTTY: tty.isatty(2) });
module.exports = { supportsColor, stdout, stderr };
