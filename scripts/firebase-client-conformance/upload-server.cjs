"use strict";
// Synthetic write-only endpoint. Keep the raw uploaded bytes for assertions.
const http = require("node:http"),
  assert = require("node:assert/strict");
async function listen() {
  const state = { requests: [], files: [], sessions: new Map(), errors: [] };
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, state.origin),
        h = req.headers;
      const body = [];
      for await (const part of req) body.push(part);
      const raw = Buffer.concat(body);
      if (await state.handle?.(req, res, raw)) return;
      assert.equal(req.method, "POST");
      const command = h["x-goog-upload-command"],
        protocol = h["x-goog-upload-protocol"];
      const record = { command, protocol, bytes: raw.length, headers: h, url };
      state.requests.push(record);
      const reply = (code = 200, obj = {}) => {
        res.writeHead(code, { "Content-Type": "application/json" });
        res.end(JSON.stringify(obj));
      };
      if (state.status) return reply(state.status);
      let file;
      if (protocol) {
        assert.match(url.pathname, /^\/v0\/b\/[\w.-]+\/o$/);
        const bucket = url.pathname.split("/")[3],
          name = url.searchParams.get("name");
        if (command === "start") {
          const data = JSON.parse(raw);
          const length = Number(h["x-goog-upload-header-content-length"]);
          assert.equal(
            h["x-goog-upload-header-content-type"],
            data.contentType,
          );
          assert.equal(protocol, "resumable");
          assert.equal(data.name, name);
          if (
            state.rules &&
            (!h.authorization ||
              length >= 5242880 ||
              !data.contentType.startsWith("image/"))
          )
            return reply(403);
          const key = "/session/" + state.sessions.size;
          state.sessions.set(key, {
            bucket,
            name,
            length,
            data,
            bytes: [],
            size: 0,
          });
          res.setHeader(
            "x-goog-upload-url",
            state.nextURL || state.origin + key,
          );
          res.setHeader("x-goog-upload-status", "active");
          return res.end();
        }
        assert.equal(protocol, "multipart");
        const boundary = h["content-type"].split("boundary=")[1];
        const start = raw.indexOf("\r\n\r\n") + 4;
        const metadataEnd = raw.indexOf("\r\n--" + boundary, start);
        const data = JSON.parse(raw.subarray(start, metadataEnd));
        assert.equal(data.name, name);
        const bytesStart = raw.indexOf("\r\n\r\n", metadataEnd) + 4;
        assert.match(
          raw.subarray(metadataEnd, bytesStart).toString(),
          /Content-Type:/i,
        );
        const bytesEnd = raw.lastIndexOf("\r\n--" + boundary + "--");
        assert.ok(bytesEnd >= bytesStart);
        if (
          state.rules &&
          (!h.authorization || !data.contentType.startsWith("image/"))
        )
          return reply(403);
        file = {
          bucket,
          name,
          data,
          bytes: [raw.subarray(bytesStart, bytesEnd)],
        };
      } else {
        file = state.sessions.get(url.pathname);
        assert.ok(file);
        if (command === "query") {
          res.setHeader(
            "x-goog-upload-size-received",
            String(state.reported ?? file.size),
          );
          res.setHeader("x-goog-upload-status", "active");
          return res.end();
        }
        assert.equal(Number(h["x-goog-upload-offset"]), file.size);
        file.bytes.push(raw);
        file.size += raw.length;
        if (command === "upload") {
          if (state.dropAt === file.size) return reply(503);
          res.setHeader("x-goog-upload-status", "active");
          return res.end();
        }
        assert.equal(command, "upload, finalize");
        assert.equal(file.size, file.length);
        res.setHeader("x-goog-upload-status", "final");
      }
      file.body = Buffer.concat(file.bytes);
      state.files.push(file);
      reply(200, {
        ...file.data,
        bucket: file.bucket,
        size: String(file.body.length),
        generation: "1",
        metageneration: "1",
        updated: "2026-12-01T00:00:00Z",
        timeCreated: "2026-12-01T00:00:00Z",
        ...state.override,
      });
    } catch (e) {
      state.errors.push(e);
      res.writeHead(400);
      res.end();
    }
  });
  await new Promise((resolve, reject) =>
    server.once("error", reject).listen(0, "127.0.0.1", resolve),
  );
  state.port = server.address().port;
  state.origin = "http://127.0.0.1:" + state.port;
  state.close = () => {
    server.close();
    server.closeAllConnections?.();
    if (state.errors.length) throw state.errors[0];
  };
  return state;
}
module.exports = { listen };
