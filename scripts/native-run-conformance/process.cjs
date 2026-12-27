"use strict";
const { PassThrough } = require("node:stream");
const { EventEmitter } = require("node:events");
const { mobile } = require("./fixture.cjs");
const { chunks } = require("./output.cjs");

// Exercise native-run's own stderr and stdout pipelines. No process is
// started. SDK paths and device arguments terminate at the fake spawn.
async function simulate(split, kind, channel, message, width, through2) {
  const fake = Object.assign(new EventEmitter(), {
    stdout: new PassThrough(),
    stderr: new PassThrough(),
    unref() {},
  });
  const data = "INFO | Demo 📱\r\n" + message;
  const split2 = (...args) => split(...args);
  const overrides = {
    split2,
    ...(through2 ? { through2 } : {}),
    child_process: {
      spawn() {
        setImmediate(() => {
          for (const part of chunks(data, width)) fake[channel].write(part);
          fake[channel].end();
          setImmediate(() => fake.emit("close", kind === "adb" ? 0 : 1));
        });
        return fake;
      },
    },
    "./sdk": {
      getSDKPackage: async () => ({ location: "virtual" }),
      supplementProcessEnv: () => ({}),
    },
    "./adb": { waitForDevice: () => new Promise(() => {}) },
  };
  const tools = mobile("android/utils/" + kind, overrides);
  const sdk = { root: "virtual" };
  try {
    if (kind === "adb")
      await tools.installApk(sdk, { serial: "synthetic" }, "sample.apk");
    else await tools.spawnEmulator(sdk, { id: "Demo" }, 5554);
    return { ok: true };
  } catch (error) {
    return { code: error.code, message: error.message };
  } finally {
    fake.stdout.destroy();
    fake.stderr.destroy();
  }
}
module.exports = { simulate };
