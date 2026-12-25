"use strict";
const assert = require("node:assert/strict");
const { PassThrough, Stream } = require("node:stream");
const { fixture, confirmations } = require("./inquirer.cjs");
const { candidate } = require("./callers.cjs");
const Mute = candidate("vmute-stream");
const app = fixture("mute-stream");
const current = require("./mute/node_modules/mute-stream");

function trace(Ctor, options, steps) {
  const stream = new Ctor(options);
  const events = [];
  stream.on("data", (value) => events.push(["data", value]));
  stream.on("end", () => events.push(["end"]));
  for (const [op, value] of steps) {
    const returned = stream[op](value);
    events.push([op, stream.muted, returned]);
  }
  return events;
}
function exercise(Ctor) {
  const out = new PassThrough(),
    source = new PassThrough();
  const events = [];
  out.on("data", (part) => events.push(part.toString()));
  Object.assign(out, { columns: 53, rows: 17, isTTY: true });
  const stream = new Ctor();
  source.pipe(stream).pipe(out, { end: false });
  events.push([stream.isTTY, stream.rows, stream.columns]);
  source.write("visible");
  stream.mute();
  source.write("muted");
  out.columns = 32;
  events.push(stream.columns);
  stream.unmute();
  source.write("shown");
  stream.end("done");
  events.push(out.writableEnded);
  source.destroy();
  out.destroy();
  return events;
}
async function main() {
  let traces = 0;
  for (const reference of [app, current]) {
    assert.deepEqual(exercise(Mute), exercise(reference));
    for (const options of [
      undefined,
      { replace: "*" },
      { replace: "#", prompt: "? " },
    ]) {
      for (const tail of ["last", undefined]) {
        for (let bits = 0; bits < 128; bits++) {
          const steps = [];
          for (const [i, chunk] of [
            "start",
            "a",
            "bc",
            "\x1b[2K",
            "? yes",
            "\r\n",
            "é",
          ].entries()) {
            steps.push([bits & (1 << i) ? "mute" : "unmute"], ["write", chunk]);
          }
          steps.push(["end", tail]);
          assert.deepEqual(
            trace(Mute, options, steps),
            trace(reference, options, steps),
          );
          traces++;
        }
      }
    }
  }
  let instances = 0,
    mutes = 0;
  class Instrumented extends Mute {
    constructor(...args) {
      super(...args);
      instances++;
    }
    mute() {
      mutes++;
      return super.mute();
    }
  }
  const prompts = await confirmations({ "mute-stream": Instrumented });
  assert.equal(instances, prompts);
  assert.ok(mutes >= instances);
  let sizes = 0;
  const width = candidate("vcli-width");
  const paired = await confirmations({
    "mute-stream": Instrumented,
    "cli-width": (opts) => {
      sizes++;
      return width(opts);
    },
  });
  assert.equal(instances, prompts + paired);
  assert.ok(sizes >= paired);
  console.log({ traces, prompts, paired, instances, mutes, sizes });
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
