"use strict";
function hasFlag(flag, args = process.argv) {
  const token = flag.startsWith("-")
    ? flag
    : (flag.length === 1 ? "-" : "--") + flag;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--") return false;
    if (args[i] === token) return true;
  }
  return false;
}
module.exports = hasFlag;
