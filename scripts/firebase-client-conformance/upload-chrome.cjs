"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const { spawn, execFileSync } = require("node:child_process");
const { listen } = require("./upload-server.cjs");
const chrome =
  process.env.CHROME_BIN ||
  [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((file) => fs.existsSync(file));
// Only the local test identity is understood by this server. No project or
// persisted browser credentials are used.
function identity() {
  const now = Math.floor(Date.now() / 1000);
  const segment = (value) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const idToken = [
    segment({ alg: "none", typ: "JWT" }),
    segment({
      sub: "test-user",
      user_id: "test-user",
      iat: now,
      auth_time: now,
      exp: now + 3600,
      firebase: { sign_in_provider: "custom" },
    }),
    "",
  ].join(".");
  return {
    idToken,
    refreshToken: "fixture",
    expiresIn: "3600",
    localId: "test-user",
  };
}
async function scene(script, inspect) {
  assert.ok(chrome, "Chrome required");
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-upload-"));
  const host = await listen(),
    account = identity();
  let processHandle, deadline, exited;
  host.rules = true;
  try {
    const report = await new Promise((resolve, reject) => {
      deadline = setTimeout(
        () => reject(Error("Upload scene timed out")),
        30000,
      );
      host.handle = (req, res, body) => {
        const route = new URL(req.url, host.origin).pathname;
        const send = (type, data) => {
          res.setHeader("Content-Type", type);
          res.end(data);
          return true;
        };
        const json = (value) => send("application/json", JSON.stringify(value));
        if (route === "/") {
          res.setHeader(
            "Content-Security-Policy",
            "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'",
          );
          return send(
            "text/html",
            '<!doctype html><body><main></main><script src="/browser.js"></script>',
          );
        }
        if (route === "/browser.js") return send("text/javascript", script);
        if (route === "/favicon.ico") return send("text/plain", "");
        if (route.endsWith("/accounts:signInWithCustomToken")) {
          assert.equal(JSON.parse(body).token, "fixture");
          return json(account);
        }
        if (route.endsWith("/accounts:lookup")) {
          assert.equal(JSON.parse(body).idToken, account.idToken);
          return json({
            users: [{ localId: account.localId, providerUserInfo: [] }],
          });
        }
        if (route === "/report") {
          const result = JSON.parse(body);
          json({});
          if (result.error) reject(Error(result.error));
          else resolve(result);
          return true;
        }
        return inspect?.(route, req, res, body, host) ?? false;
      };
      processHandle = spawn(
        chrome,
        [
          "--headless",
          "--no-first-run",
          "--disable-background-networking",
          "--disable-dev-shm-usage",
          "--user-data-dir=" + profile,
          host.origin,
        ],
        { stdio: "ignore" },
      );
      processHandle.on("error", reject);
      exited = new Promise((done) =>
        processHandle.once("close", (code) => {
          done();
          reject(Error("Browser stopped: " + code));
        }),
      );
    });
    assert.ok(host.files.length > 0);
    for (const r of host.requests) {
      if (r.headers.authorization)
        assert.equal(r.headers.authorization, "Firebase " + account.idToken);
    }
    return { report, files: host.files, requests: host.requests };
  } finally {
    clearTimeout(deadline);
    processHandle?.kill();
    await exited;
    fs.rmSync(profile, {
      recursive: true,
      force: true,
      maxRetries: 6,
      retryDelay: 100,
    });
    host.close();
  }
}
module.exports = { scene };
async function compare(entry) {
  const expected = [];
  for (const file of ["", entry]) {
    const script = execFileSync(
      "bun",
      [path.join(__dirname, "upload-build.mjs"), file],
      { maxBuffer: 8e6 },
    );
    const { report, files, requests } = await scene(script);
    assert.deepEqual(report.states, [
      "success",
      "success",
      "storage/unauthorized",
      "storage/unauthorized",
      "storage/unauthorized",
    ]);
    assert.equal(files.length, 2);
    assert.equal(files[0].name, "trip-uploads/fixture/pass.png");
    assert.ok(files[0].body.equals(Buffer.alloc(128, 42)));
    assert.ok(files[1].body.equals(Buffer.alloc(5242879, 42)));
    assert.equal(requests.at(-1).headers.authorization, undefined);
    for (const request of requests.slice(0, -1))
      assert.ok(request.headers.authorization);
    const rows = requests.map((r) => [
      r.protocol,
      r.command,
      r.headers["x-goog-upload-offset"],
    ]);
    if (file) assert.deepEqual(rows, expected);
    else expected.push(...rows);
  }
  console.log(
    "Chrome: signed-in uploads, byte integrity, size and MIME rejections, sign-out match the Firebase control",
  );
}
if (require.main === module)
  compare(
    process.env.VCLIENT_ENTRY ||
      path.resolve(__dirname, "../../packages/vfirebase-storage/index.mjs"),
  ).catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
