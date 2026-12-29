"use strict";
// Use the same Node peer for both clients, including measurements on Bun.
const { spawn } = require("node:child_process");
const { once } = require("node:events");
if (require.main === module) {
  const { WebSocketServer } = require("ws");
  const secure = process.argv[2] === "tls";
  const cert = (kind) =>
    require("node:fs").readFileSync(
      __dirname + "/../../packages/vagent-base/test/tls-" + kind + ".pem",
    );
  const transport = secure
    ? require("node:https").createServer({
        key: cert("key"),
        cert: cert("cert"),
      })
    : require("node:http").createServer();
  const server = new WebSocketServer({
    server: transport,
    perMessageDeflate: false,
  });
  transport.listen(0, "127.0.0.1");
  server.on("listening", () =>
    process.stdout.write(String(server.address().port) + "\n"),
  );
  server.on("headers", (headers) =>
    headers.push("Set-Cookie: fromPeer=yes; Path=/"),
  );
  server.on("connection", (client, req) => {
    client.on("error", () => {});
    if (req.url === "/headers")
      client.send(
        JSON.stringify({
          origin: req.headers.origin,
          cookie: req.headers.cookie,
          agent: req.headers["user-agent"],
        }),
      );
    if (req.url === "/split") {
      client.send(Buffer.from([0xe2]), { binary: false, fin: false });
      client.ping("tick");
      client.send(Buffer.from([0x82, 0xac]), { binary: false, fin: true });
      client.once("pong", (p) => client.send("pong:" + p.toString()));
    }
    if (req.url === "/large") client.send("longer than limit");
    client.on("message", (data, binary) => client.send(data, { binary }));
  });
  process.stdin.resume();
  process.stdin.on("end", () => process.exit());
} else
  module.exports = async function peer(secure = false) {
    const proc = spawn("node", [__filename, secure ? "tls" : "plain"], {
      stdio: ["pipe", "pipe", "inherit"],
    });
    const timer = setTimeout(() => proc.kill(), 15000);
    try {
      const port = await Promise.race([
        once(proc.stdout, "data").then(([b]) => Number(b.toString())),
        once(proc, "exit").then(() => {
          throw Error("Loopback peer exited");
        }),
      ]);
      if (!Number.isInteger(port) || port < 1)
        throw new Error("Peer port unavailable");
      return {
        url: (secure ? "wss" : "ws") + "://127.0.0.1:" + port,
        stop: () => proc.kill(),
      };
    } finally {
      clearTimeout(timer);
    }
  };
