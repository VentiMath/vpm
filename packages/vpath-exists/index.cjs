"use strict";
const { existsSync, promises } = require("node:fs");
async function exists(path) {
  try {
    await promises.access(path);
    return true;
  } catch {
    return false;
  }
}
exists.sync = function sync(path) {
  try {
    return existsSync(path);
  } catch {
    return false;
  }
};
module.exports = exists;
