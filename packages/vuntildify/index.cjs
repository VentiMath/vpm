"use strict";
const os = require("node:os");
const home = os.homedir();
let account;

function untildify(path) {
  if (typeof path !== "string")
    throw new TypeError("Expected a string, got " + typeof path);
  if (path.charCodeAt(0) !== 126) return path;
  if (path.length === 1) return home;
  if (path[1] === "/" || path[1] === "\\") return home + path.slice(1);

  // A named path may be expanded only for the effective account. Machines
  // without a user database can still expand the ordinary home shorthand.
  if (account === undefined) {
    try {
      account = os.userInfo().username || null;
    } catch {
      account = null;
    }
  }
  if (!account || !path.startsWith(account, 1)) return path;
  const end = account.length + 1;
  if (end === path.length) return home;
  if (path[end] !== "/" && path[end] !== "\\") return path;
  return home + path.slice(end);
}
module.exports = untildify;
