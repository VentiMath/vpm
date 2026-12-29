"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict"),
  { once } = require("node:events");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  path.join(root, fixture, "package.json"),
);
let server;
const sockets = [];
function echo(name, body) {
  return {
    name,
    async: true,
    async make(line) {
      server ??= await control("./ws-peer.cjs")();
      const Client = line === "ws" ? control("ws") : require("../index.cjs");
      const client = new Client(server.url, { perMessageDeflate: false });
      sockets.push(client);
      await once(client, "open");
      let deliver;
      client.on("message", (data, binary) => deliver([data, binary]));
      return () =>
        new Promise((resolve) => {
          deliver = resolve;
          client.send(body);
        });
    },
    validate([data, binary]) {
      assert.equal(binary, typeof body !== "string");
      assert.deepEqual(data, Buffer.from(body));
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "ws",
    vpm: "vws",
    cases: [
      echo("Text echo", "Status update"),
      echo("4 KiB binary echo", Buffer.alloc(4096, 33)),
      echo("64 KiB binary echo", Buffer.alloc(65536, 42)),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "frames.cjs",
      "bench/compare.cjs",
      fixture + "ws-peer.cjs",
      fixture + "package-lock.json",
    ],
    async cleanup() {
      for (const ws of sockets) ws.terminate();
      server?.stop();
    },
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
