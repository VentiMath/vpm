"use strict";
const create = require("./yargs.cjs");
const current = create(process.argv.slice(2));
// The CLI uses the singleton. Factory calls always get their own registration.
for (const key of Object.getOwnPropertyNames(Object.getPrototypeOf(current))) {
  if (key !== "constructor" && key !== "argv")
    createCommand[key] = current[key].bind(current);
}
function createCommand(...args) {
  return create(...args);
}
Object.defineProperty(createCommand, "argv", { get: () => current.argv });
module.exports = createCommand;
