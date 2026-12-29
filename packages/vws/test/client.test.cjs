"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const W = require("vws");
test("both entry points expose one client and the browser constants", async () => {
  const api = await import("vws");
  assert.equal(W, api.default);
  assert.equal(W.WebSocket, api.WebSocket);
  for (const [state, value] of Object.entries({
    CONNECTING: 0,
    OPEN: 1,
    CLOSING: 2,
    CLOSED: 3,
  })) {
    assert.equal(W[state], value);
    assert.equal(W.prototype[state], value);
  }
});
test("invalid inputs fail before requesting a connection", () => {
  const url = "ws://localhost";
  for (const x of [
    "file:///a",
    url + "#",
    url + "#section",
    "ws://user:secret@localhost",
  ])
    assert.throws(() => new W(x));
  for (const p of [["app", "app"], ["two words"], [""], ["x\r\ny"]])
    assert.throws(() => new W(url, p));
  for (const name of [
    "Host",
    "Connection",
    "Sec-WebSocket-Extensions",
    "UPGRADE",
    "Content-Length",
  ])
    assert.throws(() => new W(url, { headers: { [name]: "x" } }));
  assert.throws(() => new W(url, { maxPayload: 0 }), RangeError);
});
test("cancel before open, report exactly one error and close", async () => {
  const w = new W("ws://127.0.0.1:1");
  assert.equal(w.readyState, W.CONNECTING);
  assert.throws(() => w.send("test"), /CONNECTING/);
  let errors = 0;
  w.on("error", () => errors++);
  const closed = new Promise((resolve) => w.once("close", resolve));
  w.terminate();
  assert.equal(await closed, 1006);
  assert.equal(w.readyState, W.CLOSED);
  assert.equal(errors, 1);
  w.close();
});
