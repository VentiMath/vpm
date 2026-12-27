"use strict";
const assert = require("node:assert/strict");
const { PassThrough } = require("node:stream");
const { EventEmitter } = require("node:events");
const { finished } = require("node:stream/promises");
const { candidate, mobile } = require("./fixture.cjs");
const { adb, emulator, diagnostics, chunks } = require("./output.cjs");
const upstream = require("split2"),
  vpm = candidate("vsplit2");
async function read(split, parts, options) {
  const lines = [],
    stream = split(options);
  stream.on("data", (line) => lines.push(line));
  const done = finished(stream);
  for (const part of parts) stream.write(part);
  stream.end();
  await done;
  return lines;
}

// Exercise native-run's own stderr and stdout pipelines. No process is
// started. SDK paths and device arguments terminate at the fake spawn.
async function simulate(split, kind, channel, message, width) {
  const fake = Object.assign(new EventEmitter(), {
    stdout: new PassThrough(),
    stderr: new PassThrough(),
    unref() {},
  });
  const data = "INFO | Demo 📱\r\n" + message;
  const split2 = (...args) => split(...args);
  const overrides = {
    split2,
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
async function compare() {
  const records = [
    "",
    "\n",
    "\r\n",
    "x\r\ny\n\nlast\r",
    "\ufeffa\r\nb",
    "a\nb\nc",
    "\n\n\n",
    diagnostics.join("\r\n"),
    ...adb,
    ...emulator,
  ];
  let reads = 0,
    processes = 0;
  for (const text of records) {
    const bytes = Buffer.from(text);
    for (let i = 0; i <= bytes.length; i++) {
      const parts = [bytes.subarray(0, i), bytes.subarray(i)];
      assert.deepEqual(await read(vpm, parts), await read(upstream, parts));
      reads++;
    }
  }
  for (const width of [1, 7, 512]) {
    for (const [kind, channel, messages] of [
      ["adb", "stderr", adb],
      ["emulator", "stdout", emulator],
      ["emulator", "stderr", emulator],
    ]) {
      for (const message of messages) {
        const input = [
          kind,
          channel,
          message + (width === 512 ? "" : "\r\n"),
          width,
        ];
        const baseline = await simulate(upstream, ...input);
        assert.match(baseline.code, /^ERR_/, JSON.stringify(baseline));
        assert.deepEqual(await simulate(vpm, ...input), baseline);
        processes++;
      }
    }
  }
  for (const impl of [upstream, vpm])
    assert.deepEqual(await simulate(impl, "adb", "stderr", "Success\n", 1), {
      ok: true,
    });
  console.log(
    reads,
    "stream comparisons and",
    processes + 1,
    "native-run process outcomes matched",
  );
  const limit = { maxLength: 4 };
  assert.deepEqual(await read(upstream, ["12345\nok"], limit), ["12345", "ok"]);
  await assert.rejects(
    read(upstream, ["12345", "\nok"], limit),
    /maximum buffer/,
  );
  for (const parts of [["12345\nok"], ["12345", "\nok"]]) {
    await assert.rejects(read(vpm, parts, limit), /maximum buffer/);
    assert.deepEqual(await read(vpm, parts, { ...limit, skipOverflow: true }), [
      "ok",
    ]);
  }
  await assert.rejects(
    read(upstream, ["1234\r", "\n"], limit),
    /maximum buffer/,
  );
  assert.deepEqual(await read(vpm, ["1234\r", "\n"], limit), ["1234"]);
  console.log("Length limits and CRLF checks passed");
}
const timeout = setTimeout(() => {
  console.error("Output comparisons timed out");
  process.exitCode = 1;
}, 30000);
compare()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => clearTimeout(timeout));
