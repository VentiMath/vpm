"use strict";
const { listen } = require("./upload-server.cjs");
const assert = require("node:assert/strict");
const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
async function serve() {
  const host = await listen();
  let serial = 0;
  host.calls = [];
  host.user = null;
  function issue() {
    const now = Math.floor(Date.now() / 1000),
      id = host.user.localId;
    const payload = {
      sub: id,
      user_id: id,
      iat: now,
      auth_time: now,
      exp: now + 3600,
      canImpersonate: !!host.claim,
      firebase: { sign_in_provider: host.provider },
    };
    const idToken =
      encode({ alg: "none", typ: "JWT" }) + "." + encode(payload) + ".fixture";
    host.token = idToken;
    return {
      localId: id,
      idToken,
      refreshToken: "synthetic-" + ++serial,
      expiresIn: "3600",
    };
  }
  host.handle = async (req, res, raw) => {
    const u = new URL(req.url, host.origin);
    if (!/^\/(identitytoolkit|securetoken)\.googleapis\.com\//.test(u.pathname))
      return host.extra?.(u, req, res, raw);
    assert.equal(u.searchParams.get("key"), "fixture");
    const call = u.pathname.split(/[:/]/).at(-1),
      input =
        call === "token"
          ? Object.fromEntries(new URLSearchParams(raw.toString()))
          : JSON.parse(raw);
    host.calls.push({ call, input });
    const send = (value, status = 200) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(value));
      return true;
    };
    const fail = (message) => send({ error: { message, code: 400 } }, 400);
    if (host.intercept && (await host.intercept(call, input, send, fail)))
      return true;
    if (call === "lookup") {
      if (!host.user || input.idToken !== host.token)
        return fail("INVALID_ID_TOKEN");
      return send({ users: [host.user] });
    }
    if (call === "token") {
      assert.equal(input.grant_type, "refresh_token");
      assert.ok(input.refresh_token);
      const t = issue();
      return send({
        access_token: t.idToken,
        id_token: t.idToken,
        refresh_token: t.refreshToken,
        user_id: t.localId,
        expires_in: t.expiresIn,
        token_type: "Bearer",
      });
    }
    const form = new URLSearchParams(input.postBody);
    if (call === "signInWithPassword" && input.password !== "synthetic")
      return fail("INVALID_LOGIN_CREDENTIALS");
    if (call === "signInWithCustomToken" && input.token !== "fixture")
      return fail("INVALID_CUSTOM_TOKEN");
    const provider = {
      signUp: "anonymous",
      signInWithPassword: "password",
      signInWithCustomToken: "custom",
      signInWithIdp: form.get("providerId") || host.popupProvider,
    }[call];
    if (!provider) return fail("OPERATION_NOT_ALLOWED");
    if (input.idToken && input.idToken !== host.token)
      return fail("INVALID_ID_TOKEN");
    const email = "demo@example.invalid";
    if (!input.idToken) {
      host.provider = provider;
      host.user = {
        localId: provider === "anonymous" ? "guest" : "test-user",
        providerUserInfo: [],
        createdAt: "1700000000000",
        lastLoginAt: "1700000001000",
      };
    }
    if (!["anonymous", "custom"].includes(provider)) {
      Object.assign(host.user, {
        email,
        displayName: "Fixture",
        emailVerified: true,
      });
      host.user.providerUserInfo.push({
        providerId: provider,
        rawId: email,
        email,
      });
    }
    const result = issue();
    if (call === "signInWithCustomToken") delete result.localId;
    return send({
      ...result,
      providerId: provider,
      isNewUser: call === "signUp",
    });
  };
  return host;
}
module.exports = { serve };
