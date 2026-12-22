"use strict";
const defaults = new Map([
  ["http", 80],
  ["ws", 80],
  ["https", 443],
  ["wss", 443],
  ["ftp", 21],
  ["gopher", 70],
]);
module.exports = function required(port, protocol) {
  const number = Number(port);
  if (!number) return false;
  const end = protocol.indexOf(":");
  const scheme = end < 0 ? protocol : protocol.slice(0, end);
  return scheme !== "file" && defaults.get(scheme) !== number;
};
