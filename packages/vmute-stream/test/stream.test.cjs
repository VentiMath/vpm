"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { PassThrough, Stream } = require("node:stream");
const MuteStream = require("vmute-stream");

test("both module paths expose a classic stream", async () => {
  assert.equal((await import("vmute-stream")).default, MuteStream);
  assert.ok(new MuteStream() instanceof Stream);
});
test("mute drops bytes immediately and never replays them", () => {
  const m = new MuteStream(),
    out = [];
  const block = Buffer.from("sync");
  m.on("data", (s) => out.push(s));
  m.on("end", () => out.push("end"));
  m.write(block);
  m.mute();
  assert.equal(m.write(Buffer.from("discard")), true);
  m.unmute();
  m.write("prompt");
  m.mute();
  m.end("hidden");
  m.end("again");
  m.unmute();
  m.write("late");
  assert.equal(out[0], block);
  assert.deepEqual(out, [block, "prompt", "end"]);
});
test("live geometry and TTY state follow the output", () => {
  const src = Object.assign(new PassThrough(), {
    rows: 10,
    columns: 20,
    isTTY: false,
  });
  const m = new MuteStream();
  src.pipe(m);
  assert.equal(m.columns, 20);
  const dest = Object.assign(new PassThrough(), {
    rows: 30,
    columns: 80,
    isTTY: true,
  });
  assert.equal(m.pipe(dest, { end: false }), dest);
  assert.equal(m.rows, 30);
  assert.equal(m.isTTY, true);
  dest.columns = 70;
  assert.equal(m.columns, 70);
  m.isTTY = false;
  assert.equal(m.isTTY, false);
  m.end();
  assert.equal(dest.writableEnded, false);
  src.destroy();
  dest.destroy();
});
function render(options, chunks) {
  const m = new MuteStream(options),
    parts = [];
  m.on("data", (s) => parts.push(s));
  m.mute();
  for (const chunk of chunks) m.write(chunk);
  m.end();
  return parts.join("");
}
test("redraw bytes can share a write with text or a complete label", () => {
  const config = { prompt: "? ", replace: "*" };
  for (const chunks of [
    ["\x1b[2K? hello"],
    ["\x1b[2K", "? hello"],
    ["\x1b[2K", "? ", "hello"],
  ])
    assert.equal(render(config, chunks), "\x1b[2K? *****");
  assert.equal(
    render(config, ["\x1b[1G\x1b[0Kanswer"]),
    "\x1b[1G\x1b[0K******",
  );
  assert.equal(render(config, ["? no"]), "****");
});
test("replacement is literal and accepts UTF-8 buffers and line breaks", () => {
  assert.equal(render({ replace: "$&" }, ["hi\nok"]), "$&$&\n$&$&");
  assert.equal(render({ replace: "#" }, [Buffer.from("é🙂\r\nx")]), "###\r\n#");
  assert.equal(render({ replace: "*" }, ["\x1b]8;;data\x07"]), "*".repeat(10));
});
test("pause, resume and close forward to the attached streams", () => {
  const input = new Stream(),
    output = new Stream(),
    m = new MuteStream(),
    calls = [];
  input.pause = () => calls.push("pause");
  input.resume = () => calls.push("resume");
  for (const [name, stream] of [
    ["in", input],
    ["out", output],
  ])
    for (const method of ["destroy", "destroySoon", "close"])
      stream[method] = () => calls.push(name + " " + method);
  input.pipe(m).pipe(output);
  m.pause();
  m.resume();
  m.destroySoon();
  m.close();
  m.destroy();
  assert.deepEqual(calls, [
    "pause",
    "resume",
    "out destroySoon",
    "in destroySoon",
    "out close",
    "in close",
    "out destroy",
    "in destroy",
  ]);
});
