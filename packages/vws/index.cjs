"use strict";
const { EventEmitter } = require("node:events");
const { createHash, randomBytes } = require("node:crypto");
const { isUtf8 } = require("node:buffer");
const { pack, validClose, receiver } = require("./frames.cjs");
const { isAnyArrayBuffer } = require("node:util").types;
const empty = Buffer.alloc(0);
const token = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
function bytes(value) {
  if (typeof value === "string") return Buffer.from(value);
  if (ArrayBuffer.isView(value))
    return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  if (isAnyArrayBuffer(value)) return Buffer.from(value);
  if (value == null) return empty;
  throw new TypeError("Expected a string, buffer or view");
}
function responseKey(nonce) {
  return createHash("sha1")
    .update(nonce + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")
    .digest("base64");
}
function address(input) {
  const url = new URL(input?.href ?? input);
  if (url.protocol === "http:") url.protocol = "ws:";
  if (url.protocol === "https:") url.protocol = "wss:";
  if (
    !["ws:", "wss:"].includes(url.protocol) ||
    url.href.includes("#") ||
    url.username ||
    url.password
  )
    throw new SyntaxError(
      "Expected a WebSocket URL without a fragment or credentials",
    );
  return url;
}
class WebSocket extends EventEmitter {
  #state = 0;
  #request;
  #stream;
  #timer;
  #protocol = "";
  #status = 1006;
  #reason = empty;
  #failed = false;
  #binary = "nodebuffer";
  #address;
  get url() {
    return this.#address;
  }
  get readyState() {
    return this.#state;
  }
  get protocol() {
    return this.#protocol;
  }
  get extensions() {
    return "";
  }
  get bufferedAmount() {
    return this.#stream?.writableLength ?? 0;
  }
  get binaryType() {
    return this.#binary;
  }
  set binaryType(value) {
    if (value === "arraybuffer" || value === "nodebuffer") this.#binary = value;
  }

  constructor(input, protocols = [], options = {}) {
    super();
    if (typeof protocols === "string") protocols = [protocols];
    else if (!Array.isArray(protocols)) {
      options = protocols ?? {};
      protocols = [];
    }
    const offered = new Set();
    for (const p of protocols) {
      if (typeof p !== "string" || !token.test(p) || offered.has(p))
        throw new SyntaxError("Invalid or duplicate subprotocol");
      offered.add(p);
    }
    const url = address(input);
    this.#address = url.href;
    const secure = url.protocol === "wss:";
    url.protocol = secure ? "https:" : "http:";
    const { maxPayload = 100 * 1024 * 1024, handshakeTimeout = 30000 } =
      options;
    if (!Number.isSafeInteger(maxPayload) || maxPayload <= 0)
      throw new RangeError("Expected a positive message limit");
    if (
      !Number.isSafeInteger(handshakeTimeout) ||
      handshakeTimeout < 0 ||
      handshakeTimeout > 2147483647
    )
      throw new RangeError("Invalid handshake timeout");
    const nonce = randomBytes(16).toString("base64");
    const headers = Object.create(null);
    for (const [name, value] of Object.entries(options.headers ?? {})) {
      if (
        /^(?:host$|connection$|upgrade$|content-length$|transfer-encoding$|sec-websocket-)/i.test(
          name,
        )
      )
        throw new TypeError("Reserved WebSocket header: " + name);
      headers[name.toLowerCase()] = value;
    }
    headers.upgrade = "websocket";
    headers.connection = "Upgrade";
    headers["sec-websocket-version"] = "13";
    headers["sec-websocket-key"] = nonce;
    if (offered.size)
      headers["sec-websocket-protocol"] = [...offered].join(", ");
    if (options.origin != null) headers.origin = options.origin;
    // Node's upgrade hands over a live stream. Keep any frame bytes that
    // arrived in the same packet as the HTTP response.
    const req = (this.#request = (
      secure ? require("node:https") : require("node:http")
    ).request(url, {
      method: "GET",
      agent: false,
      headers,
      rejectUnauthorized: options.rejectUnauthorized !== false,
      ca: options.ca,
    }));
    if (handshakeTimeout)
      this.#timer = setTimeout(
        () => this.#abort(new Error("WebSocket handshake timed out")),
        handshakeTimeout,
      );
    req.once("error", (error) => {
      if (!this.#stream) this.#abort(error);
    });
    req.once("response", (res) => {
      res.destroy();
      this.#abort(new Error("Unexpected server response: " + res.statusCode));
    });
    req.once("upgrade", (res, socket, remainder) => {
      if (this.#state !== 0) {
        socket.destroy();
        return;
      }
      const h = res.headers,
        chosen = h["sec-websocket-protocol"];
      if (
        res.statusCode !== 101 ||
        h.upgrade?.toLowerCase() !== "websocket" ||
        !h.connection
          ?.split(",")
          .some((s) => s.trim().toLowerCase() === "upgrade") ||
        h["sec-websocket-accept"] !== responseKey(nonce) ||
        h["sec-websocket-extensions"] !== undefined ||
        (offered.size ? !offered.has(chosen) : chosen !== undefined)
      ) {
        socket.destroy();
        this.#abort(new Error("Invalid WebSocket upgrade response"));
        return;
      }
      clearTimeout(this.#timer);
      this.#request = null;
      this.#stream = socket;
      socket.setTimeout(0);
      socket.setNoDelay(true);
      socket.on("error", (error) => this.#abort(error));
      socket.once("end", () => socket.end());
      socket.once("close", () => this.#finish());
      this.emit("upgrade", res);
      if (this.#state !== 0) return;
      this.#protocol = chosen || "";
      const read = receiver(
        maxPayload,
        (op, data) => this.#receive(op, data),
        (message, code) => {
          if (this.#state === 1) this.close(code);
          this.#report(new Error(message));
          socket.end();
        },
      );
      this.#state = 1;
      this.emit("open");
      if (remainder?.length) read(remainder);
      socket.on("data", read);
      socket.resume();
    });
    req.end();
  }
  #report(error) {
    if (!this.#failed) {
      this.#failed = true;
      this.emit("error", error);
    }
  }
  #abort(error) {
    if (this.#state === 3 || this.#failed) return;
    this.#state = 2;
    this.#request?.destroy();
    this.#stream?.destroy();
    try {
      this.#report(error);
    } finally {
      this.#finish();
    }
  }
  #finish() {
    if (this.#state === 3) return;
    clearTimeout(this.#timer);
    this.#state = 3;
    this.#request = null;
    this.#stream = null;
    this.emit("close", this.#status, this.#reason);
  }
  #receive(op, payload) {
    if (this.#state === 3) return;
    if (op === 8) {
      this.#status = payload.length ? payload.readUInt16BE(0) : 1005;
      this.#reason = Buffer.from(payload.subarray(2));
      if (this.#state === 1) {
        this.#state = 2;
        this.#stream.write(pack(8, payload));
      }
      this.#stream.end();
      this.#expire();
      return;
    }
    if (this.#state !== 1) return;
    if (op === 9) {
      this.#stream.write(pack(10, payload));
      this.emit("ping", payload);
    } else if (op === 10) this.emit("pong", payload);
    else {
      const value =
        op === 2 && this.#binary === "arraybuffer"
          ? payload.buffer.slice(
              payload.byteOffset,
              payload.byteOffset + payload.byteLength,
            )
          : payload;
      this.emit("message", value, op === 2);
    }
  }
  #write(op, data, done) {
    if (this.#state === 0) throw Error("WebSocket is not open: CONNECTING");
    if (this.#state !== 1) {
      if (done) queueMicrotask(() => done(Error("WebSocket is not open")));
      return;
    }
    this.#stream.write(pack(op, bytes(data)), done);
  }
  send(data, options = {}, done) {
    if (typeof options === "function") {
      done = options;
      options = {};
    }
    if (options.fin === false || options.mask === false)
      throw new TypeError("Client messages must be complete and masked");
    this.#write(
      (options.binary ?? typeof data !== "string") ? 2 : 1,
      data,
      done,
    );
  }
  ping(data = empty, done) {
    this.#write(9, data, done);
  }
  pong(data = empty, done) {
    this.#write(10, data, done);
  }
  #expire() {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#stream?.destroy(), 30000);
    this.#timer.unref?.();
  }
  close(code, reason = "") {
    if (this.#state >= 2) return;
    if (this.#state === 0) {
      this.terminate();
      return;
    }
    let body = empty;
    if (code !== undefined) {
      if (!validClose(code)) throw new RangeError("Invalid close code");
      const msg = bytes(reason);
      if (msg.length > 123 || !isUtf8(msg))
        throw new RangeError("Invalid close reason");
      body = Buffer.allocUnsafe(msg.length + 2);
      body.writeUInt16BE(code);
      msg.copy(body, 2);
    }
    this.#state = 2;
    this.#expire();
    this.#stream.write(pack(8, body));
  }
  terminate() {
    if (this.#state === 3) return;
    const opening = this.#state === 0;
    this.#state = 2;
    if (opening)
      queueMicrotask(() =>
        this.#abort(
          Error("WebSocket was closed before the connection was established"),
        ),
      );
    else this.#stream?.destroy();
  }
}
for (const [key, value] of Object.entries({
  CONNECTING: 0,
  OPEN: 1,
  CLOSING: 2,
  CLOSED: 3,
})) {
  for (const target of [WebSocket, WebSocket.prototype])
    Object.defineProperty(target, key, { value, enumerable: true });
}
module.exports = WebSocket;
module.exports.WebSocket = WebSocket;
