"use strict";
const { load, candidate } = require("./callers.cjs");
const { fixture } = require("./command.cjs");
// Keep the caller and observations identical on both sides. Only replace
// the command factory, leaving the intercepted worker initializer alone.
module.exports = function runner(upstream, locale = "en") {
  const create = upstream ? fixture("yargs/yargs") : candidate("vyargs");
  const bridge = load(require.resolve("./command.cjs"), {
    "./callers.cjs": {
      load: () => ({ Yargs: (tokens) => create(tokens).locale(locale) }),
    },
  });
  return bridge.command({});
};
