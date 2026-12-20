"use strict";
const { requireValue, AuthError } = require("./transport.cjs");
class OAuthProvider {
  constructor(providerId) {
    requireValue(
      ["google.com", "apple.com"].includes(providerId),
      "invalid-provider-id",
    );
    this.providerId = providerId;
    this.scopes = new Set();
  }
  addScope(value) {
    this.scopes.add(value);
    return this;
  }
  getScopes() {
    return Array.from(this.scopes);
  }
  credential({ idToken, accessToken, rawNonce }) {
    requireValue(idToken || accessToken, "argument-error");
    if (this.providerId === "apple.com")
      requireValue(idToken && rawNonce, "missing-or-invalid-nonce");
    return Object.freeze({
      providerId: this.providerId,
      signInMethod: this.providerId,
      idToken: idToken ?? undefined,
      accessToken: accessToken ?? undefined,
      nonce: rawNonce,
    });
  }
}
class GoogleAuthProvider extends OAuthProvider {
  static PROVIDER_ID = "google.com";
  static GOOGLE_SIGN_IN_METHOD = "google.com";
  constructor() {
    super("google.com");
    this.addScope("profile");
  }
  static credential(idToken, accessToken) {
    return new GoogleAuthProvider().credential({ idToken, accessToken });
  }
}
function exchange(credential) {
  const { providerId, idToken, accessToken, nonce } = credential;
  new OAuthProvider(providerId).credential({
    idToken,
    accessToken,
    rawNonce: nonce,
  });
  const body = new URLSearchParams({ providerId });
  if (idToken) body.set("id_token", idToken);
  if (accessToken) body.set("access_token", accessToken);
  if (nonce) body.set("nonce", nonce);
  return { requestUri: "http://localhost", postBody: body.toString() };
}
const allowed = {
  "google.com": "https://accounts.google.com",
  "apple.com": "https://appleid.apple.com",
};
// Read a same-origin callback document. No third-party window can deliver
// credentials with an arbitrary postMessage. The server verifies sessionId.
async function browserPopupRedirectResolver(provider, io) {
  requireValue(
    typeof window !== "undefined" && window.isSecureContext,
    "operation-not-supported-in-this-environment",
  );
  const providerId = provider.providerId;
  requireValue(Object.hasOwn(allowed, providerId), "invalid-provider-id");
  const callback = location.origin + "/vfirebase-auth/callback";
  const win = requireValue(
    window.open("about:blank", "_blank", "popup,width=520,height=690"),
    "popup-blocked",
  );
  try {
    win.opener = null;
    const reply = await io.send("createAuthUri", {
      providerId,
      continueUri: callback,
      oauthScope: provider.getScopes().join(" "),
      ...(providerId === "google.com" ? { authFlowType: "CODE_FLOW" } : {}),
    });
    const url = new URL(reply.authUri);
    const local =
      location.hostname === "127.0.0.1" && url.origin === location.origin;
    requireValue(
      (url.origin === allowed[providerId] || local) &&
        url.searchParams.get("redirect_uri") === callback &&
        reply.sessionId,
      "invalid-auth-event",
    );
    const state = requireValue(
      url.searchParams.get("state"),
      "invalid-auth-event",
    );
    win.location.replace(url.href);
    const deadline = Date.now() + 180000;
    while (!win.closed && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      let document, href;
      try {
        document = win.document;
        href = win.location.href;
      } catch {
        continue;
      }
      if (!document || document.readyState !== "complete") continue;
      const target = new URL(href);
      if (target.origin + target.pathname !== callback) continue;
      const postBody = document.getElementById(
        "vfirebase-auth-response",
      )?.textContent;
      const fields = postBody
        ? new URLSearchParams(postBody)
        : target.searchParams;
      requireValue(
        fields.getAll("state").length === 1 && fields.get("state") === state,
        "invalid-auth-event",
      );
      if (fields.has("error")) throw new AuthError("popup-closed-by-user");
      requireValue(
        fields.get("code") || fields.get("id_token"),
        "invalid-auth-event",
      );
      return {
        requestUri: href,
        sessionId: reply.sessionId,
        ...(postBody ? { postBody } : {}),
      };
    }
    throw new AuthError(win.closed ? "popup-closed-by-user" : "timeout");
  } finally {
    win.close();
  }
}
module.exports = {
  GoogleAuthProvider,
  OAuthProvider,
  exchange,
  browserPopupRedirectResolver,
};
