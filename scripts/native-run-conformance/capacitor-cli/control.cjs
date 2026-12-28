"use strict";
const path = require("node:path");
const { Writable } = require("node:stream");
const {
  project,
} = require("../../../packages/vcapacitor-cli/test/project.fixture.cjs");
const cli = path.resolve(
  __dirname,
  "../../env-paths-conformance/node_modules/@capacitor/cli/dist",
);
async function control(p, platform) {
  const old = process.cwd();
  process.chdir(p.cwd);
  try {
    require(path.join(cli, "log.js")).output.stream = new Writable({
      write(_chunk, _codec, done) {
        done();
      },
    });
    const config = await require(path.join(cli, "config.js")).loadConfig();
    const { syncCommand } = require(path.join(cli, "tasks/sync.js"));
    return async () => {
      const before = process.cwd();
      process.chdir(p.cwd);
      try {
        await syncCommand(config, platform);
      } finally {
        process.chdir(before);
      }
    };
  } finally {
    process.chdir(old);
  }
}
module.exports = { control, project };
