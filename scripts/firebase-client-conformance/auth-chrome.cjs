"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const { spawn, execFileSync } = require("node:child_process");
const { serve } = require("./auth-server.cjs");
const { handleAuthCallback } = require(
  process.env.VAUTH_CALLBACK || "../../packages/vfirebase-auth/callback.cjs",
);
const chrome =
  process.env.CHROME_BIN ||
  [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((file) => fs.existsSync(file));
async function run() {
  assert.ok(chrome);
  const build = (entry) =>
    execFileSync("bun", [path.join(__dirname, "auth-build.mjs"), entry], {
      maxBuffer: 8e6,
    });
  const control = build(""),
    candidate = build(
      process.env.VAUTH_BROWSER ||
        path.resolve(__dirname, "../../packages/vfirebase-auth/index.mjs"),
    );
  const host = await serve(),
    profile = fs.mkdtempSync(path.join(os.tmpdir(), "auth-flow-"));
  let timer,
    browser,
    exit,
    state = 0,
    wrong = false,
    phase = 0;
  const direct = [];
  host.rules = true;
  try {
    await new Promise((resolve, reject) => {
      timer = setTimeout(
        () => reject(Error("Auth flow timed out during phase " + phase)),
        45000,
      );
      host.intercept = (call, input, send) => {
        if (call === "createAuthUri") {
          host.popupProvider = input.providerId;
          assert.equal(
            input.continueUri,
            host.origin + "/vfirebase-auth/callback",
          );
          if (input.providerId === "apple.com")
            assert.equal(input.oauthScope, "email name");
          const authUri =
            host.origin +
            "/consent?" +
            new URLSearchParams({
              redirect_uri: input.continueUri,
              state: String(++state),
            });
          return send({ authUri, sessionId: "test-" + state });
        }
        if (call === "signInWithIdp") {
          if (!input.sessionId) {
            const params = new URLSearchParams(input.postBody);
            const provider = params.get("providerId");
            direct.push([provider, !!input.idToken]);
            assert.equal(params.has("access_token"), false);
            if (provider === "apple.com") {
              const nonce = params.get("nonce");
              assert.match(nonce, /^[0-9a-f]{64}$/);
              const digest = require("node:crypto")
                .createHash("sha256")
                .update(nonce)
                .digest("hex");
              assert.equal(params.get("id_token"), "apple." + digest);
            } else {
              assert.equal(params.has("nonce"), false);
              assert.equal(params.get("id_token"), "google.browser");
            }
            return;
          }
          assert.equal(input.sessionId, "test-" + state);
          const params = input.postBody
            ? new URLSearchParams(input.postBody)
            : new URL(input.requestUri).searchParams;
          assert.equal(params.get("state"), String(state));
          assert.equal(params.get("code"), "fixture");
        }
      };
      host.extra = async (url, req, res, body) => {
        const send = (type, data) => {
          res.writeHead(200, {
            "Content-Type": type,
            "Cache-Control": "no-store",
          });
          res.end(data);
          return true;
        };
        switch (url.pathname) {
          case "/peer":
          case "/":
            phase = Number(url.search.slice(1));
            res.setHeader(
              "Content-Security-Policy",
              "default-src 'none'; frame-src 'self'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'",
            );
            return send("text/html", '<body><script src="/client"></script>');
          case "/client":
            return send("text/javascript", phase % 2 ? candidate : control);
          case "/wrong-state":
            wrong = true;
            return send("text/plain", "");
          case "/consent": {
            const value = wrong ? "wrong" : String(state);
            wrong = false;
            if (host.popupProvider === "google.com") {
              res.writeHead(302, {
                location:
                  "/vfirebase-auth/callback?code=fixture&state=" + value,
              });
              res.end();
              return true;
            }
            return send(
              "text/html",
              `<form action="/vfirebase-auth/callback" method="post"><input name="code" value="fixture"><input name="state" value="${value}"></form><script>document.forms[0].submit()</script>`,
            );
          }
          case "/vfirebase-auth/callback": {
            const response = await handleAuthCallback(
              new Request(url, {
                method: req.method,
                headers: req.headers,
                ...(req.method === "POST" ? { body } : {}),
              }),
            );
            res.writeHead(
              response.status,
              Object.fromEntries(response.headers),
            );
            res.end(await response.text());
            return true;
          }
          case "/result": {
            const result = JSON.parse(body);
            send("text/plain", "ok");
            if (result.ok) resolve();
            else reject(Error(JSON.stringify(result)));
            return true;
          }
          case "/favicon.ico":
            return send("text/plain", "");
          default:
            if (req.headers.authorization !== "Firebase " + host.token)
              throw Error("storage identity");
            return false;
        }
      };
      browser = spawn(
        chrome,
        [
          "--headless",
          "--no-first-run",
          "--disable-popup-blocking",
          "--disable-background-networking",
          "--disable-dev-shm-usage",
          "--user-data-dir=" + profile,
          host.origin + "/?0",
        ],
        { stdio: "ignore" },
      );
      browser.on("error", reject);
      exit = new Promise((done) =>
        browser.once("close", (code) => {
          done();
          reject(Error("Chrome stopped: " + code));
        }),
      );
    });
    assert.deepEqual(direct, [
      ["google.com", false],
      ["apple.com", true],
      ["apple.com", false],
      ["google.com", true],
    ]);
    assert.equal(host.files.length, 3);
    assert.ok(host.files.every((f) => f.body.equals(Buffer.alloc(275000, 7))));
    assert.equal(
      host.calls.filter((r) => r.call === "signInWithIdp").length,
      10,
    );
    console.log(
      "Chrome passed 12 reload phases across IndexedDB, local and session storage, synthetic direct tokens, popup fallback and Storage uploads",
    );
  } finally {
    clearTimeout(timer);
    browser?.kill();
    await exit;
    fs.rmSync(profile, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 100,
    });
    host.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
