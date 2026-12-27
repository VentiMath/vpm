"use strict";
const assert = require("node:assert/strict");
const { Duplex } = require("node:stream");
const { candidate, mobile } = require("../fixture.cjs");
const { simulate } = require("../process.cjs");
const { adb, emulator, diagnostics, chunks } = require("../output.cjs");
const installed = require("../node_modules/through2");
const current = require("through2").default;
const split = require("../node_modules/split2");
const vpm = candidate("vthrough2");
const lines = require("../../../packages/vsplit2");

// Both ends of the emulator console are synthetic. Reply on the next
// tick, after the parser has advanced to the corresponding line.
async function consoleReply(factory, split2, id, width) {
  const replies = ["OK\n", id + "\r\n"];
  const wire = [];
  function send(data) {
    setImmediate(() => {
      for (const slice of chunks(data, width)) socket.push(slice);
    });
  }
  const socket = new Duplex({
    read() {},
    write(msg, _, done) {
      wire.push(msg.toString());
      if (replies.length) send(replies.shift());
      done();
    },
  });
  socket.setTimeout = () => {};
  const tools = mobile("android/utils/emulator", {
    through2: factory,
    split2,
    net: {
      createConnection() {
        return socket;
      },
    },
    "@ionic/utils-fs": { readFile: async () => "test-only\n" },
  });
  const result = tools.getAVDFromEmulator({ serial: "emulator-5554" }, [
    { id: "Demo 📱" },
  ]);
  socket.emit("connect");
  send("Android Console: Authentication required\r\nOK\r\n");
  try {
    return { id: (await result).id, wire };
  } catch (err) {
    return { code: err.code, message: err.message, wire };
  } finally {
    socket.destroy();
  }
}
async function callbacks(api, mode, count) {
  const events = [];
  const stream = api(
    { objectMode: mode },
    function (c, e, done) {
      events.push([Buffer.isBuffer(c), e, c.toString()]);
      if (events.length % 3 === 1) this.push(c);
      if (events.length % 5 === 0) setImmediate(done, null, c);
      else done();
    },
    function (done) {
      done(null, "end");
    },
  );
  const out = [];
  await new Promise((resolve, reject) => {
    stream
      .on("data", (v) => out.push(v.toString()))
      .on("end", resolve)
      .on("error", reject);
    for (let i = 0; i < count; i++)
      stream.write(diagnostics[i % diagnostics.length]);
    stream.end();
  });
  return { events, out };
}
async function compare() {
  let captures = 0,
    checks = 0;
  for (const object of [false, true])
    for (const size of [0, 1, 2, 3, 8, 40, 120]) {
      const expect = await callbacks(installed, object, size);
      for (const factory of [current, vpm]) {
        assert.deepEqual(await callbacks(factory, object, size), expect);
        checks++;
      }
    }
  const trials = [
    [current, split],
    [vpm, split],
    [vpm, lines],
  ];
  for (const width of [1, 7, 512]) {
    for (const [kind, channel, messages] of [
      ["adb", "stderr", [...adb, "Success"]],
      ["emulator", "stdout", emulator],
      ["emulator", "stderr", emulator],
    ]) {
      for (const line of messages) {
        const input = [
          kind,
          channel,
          line + (width === 512 ? "" : "\r\n"),
          width,
        ];
        const reference = await simulate(split, ...input, installed);
        if (line === "Success") assert.deepEqual(reference, { ok: true });
        else assert.match(reference.code, /^ERR_/);
        for (const [factory, split2] of trials) {
          assert.deepEqual(
            await simulate(split2, ...input, factory),
            reference,
          );
          captures++;
        }
      }
    }
    for (const id of ["Demo 📱", "Unknown"]) {
      const ref = await consoleReply(installed, split, id, width);
      assert.deepEqual(ref.wire, ["auth test-only\n", "avd name\n"]);
      if (id === "Unknown") assert.match(ref.code, /UNKNOWN_AVD/);
      else assert.equal(ref.id, id);
      for (const [factory, split2] of trials) {
        assert.deepEqual(await consoleReply(factory, split2, id, width), ref);
        captures++;
      }
    }
  }
  console.log(
    checks,
    "transform comparisons and",
    captures,
    "native-run outcomes matched across three configurations",
  );
}
const timeout = setTimeout(() => {
  console.error("Transform checks timed out");
  process.exitCode = 1;
}, 30000);
compare()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => clearTimeout(timeout));
