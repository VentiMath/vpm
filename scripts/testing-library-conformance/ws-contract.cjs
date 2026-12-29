"use strict";
const assert = require("node:assert/strict"),
  { once } = require("node:events");
const { directory } = require("./caller.cjs");
const Control = require("ws"),
  api = require(directory("vws"));
const peer = require("./ws-peer.cjs");
async function direct(Client, url) {
  const ws = new Client(url + "/split", ["a", "b"]);
  const log = [];
  ws.on("message", (data, bin) => log.push([data.toString(), bin]));
  const ready = new Promise((resolve) =>
    ws.on("message", () => {
      if (log.length === 2) resolve();
    }),
  );
  const [response] = await once(ws, "upgrade");
  assert.equal(response.statusCode, 101);
  await ready;
  assert.equal(ws.protocol, "a");
  assert.deepEqual(log, [
    ["€", false],
    ["pong:tick", false],
  ]);
  for (const n of [0, 1, 125, 126, 65535, 65536]) {
    const bytes = Buffer.alloc(n, 43);
    const reply = once(ws, "message");
    await new Promise((resolve, reject) =>
      ws.send(bytes, { binary: true }, (e) => (e ? reject(e) : resolve())),
    );
    const [data, bin] = await reply;
    assert.equal(bin, true);
    assert.deepEqual(data, bytes);
  }
  const closed = once(ws, "close");
  ws.close(3001, "✓");
  const [code, reason] = await closed;
  assert.equal(code, 3001);
  assert.equal(reason.toString(), "✓");
}
async function check() {
  const srv = await peer();
  const timer = setTimeout(() => {
    console.error("Loopback timeout");
    srv.stop();
    process.exit(1);
  }, 15000);
  let win;
  try {
    await direct(Control, srv.url);
    await direct(api, srv.url);
    const secure = await peer(true);
    try {
      const untrusted = new api(secure.url);
      const failure = once(untrusted, "error");
      const closed = new Promise((r) => untrusted.once("close", r));
      assert.ok((await failure)[0] instanceof Error);
      assert.equal(await closed, 1006);
      // jsdom can explicitly disable validation on a local test window.
      const tls = new api(secure.url, { rejectUnauthorized: false });
      await once(tls, "open");
      const reply = once(tls, "message");
      tls.send("encrypted");
      assert.equal((await reply)[0].toString(), "encrypted");
      tls.close(1000);
      await once(tls, "close");
    } finally {
      secure.stop();
    }
    const limited = new api(srv.url + "/large", { maxPayload: 5 });
    const problem = once(limited, "error");
    const ended = new Promise((resolve) => limited.once("close", resolve));
    assert.match((await problem)[0].message, /limit/);
    await ended;
    let calls = 0;
    require.cache[require.resolve("ws")].exports = class extends api {
      constructor(...args) {
        super(...args);
        calls++;
      }
    };
    const { JSDOM } = require("jsdom");
    win = new JSDOM("<!doctype html>", {
      url: srv.url.replace("ws:", "http:") + "/paper",
    }).window;
    win.document.cookie = "room=12; path=/";
    const client = new win.WebSocket(srv.url + "/headers", ["notes"]);
    client.binaryType = "arraybuffer";
    const received = [];
    await new Promise((resolve, reject) => {
      client.onerror = () => reject(Error("jsdom client failed"));
      client.onopen = () => {
        client.send("welcome");
        client.send(new Uint8Array([9, 8, 7]));
      };
      client.onmessage = (e) => {
        received.push(e.data);
        if (received.length === 3) client.close(3002, "done");
      };
      client.onclose = (e) => {
        received.push([e.code, e.reason, e.wasClean]);
        resolve();
      };
    });
    assert.equal(calls, 1);
    assert.equal(client.protocol, "notes");
    const headers = JSON.parse(received[0]);
    assert.equal(headers.origin, win.location.origin);
    assert.equal(headers.agent, win.navigator.userAgent);
    assert.equal(headers.cookie, "room=12");
    assert.equal(received[1], "welcome");
    assert.deepEqual([...new Uint8Array(received[2])], [9, 8, 7]);
    assert.deepEqual(received[3], [3002, "done", true]);
    assert.match(win.document.cookie, /fromPeer=yes/);
    console.log(
      "Client, message boundaries, fragmentation, ping, limits and jsdom window, cookies, protocol, text, binary and close passed",
    );
  } finally {
    clearTimeout(timer);
    win?.close();
    srv.stop();
  }
}
check().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
