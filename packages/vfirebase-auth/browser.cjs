"use strict";
const { AuthError, requireValue } = require("./transport.cjs");
const {
  GoogleAuthProvider,
  OAuthProvider,
  exchange,
} = require("./providers.cjs");

function browser() {
  return requireValue(
    typeof window !== "undefined" &&
      window.isSecureContext &&
      window.crypto &&
      window,
    "operation-not-supported-in-this-environment",
  );
}
const hex = (bytes) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const random = (crypto) => hex(crypto.getRandomValues(new Uint8Array(32)));
function string(value, code) {
  requireValue(typeof value === "string" && value.trim().length > 0, code);
  return value;
}
function target(auth, options) {
  // In particular, never convert an explicit null link target into a sign-in.
  if (!("linkTo" in options)) return;
  const user = options.linkTo;
  requireValue(user && user === auth.currentUser, "user-mismatch");
  return user;
}
const clients = new WeakMap();

// GIS owns the button UI and allows one initialization per page. The
// returned button state identifies its owner even with several mounted forms.
function googleClient(sdk, clientId, fedcm) {
  const previous = clients.get(sdk);
  if (previous) {
    requireValue(
      previous.clientId === clientId && previous.fedcm === fedcm,
      "already-initialized",
    );
    return previous;
  }
  const client = { clientId, fedcm, active: null };
  try {
    sdk.initialize({
      client_id: clientId,
      ux_mode: "popup",
      auto_select: false,
      use_fedcm_for_button: fedcm,
      callback(response) {
        const active = client.active;
        if (!active || active.state !== response?.state) return;
        client.active = null;
        active.receive(response.credential);
      },
    });
  } catch {
    throw new AuthError("provider-sdk-unavailable");
  }
  clients.set(sdk, client);
  return client;
}

function renderGoogleButton(auth, container, options) {
  const win = browser();
  const sdk = win.google?.accounts?.id;
  requireValue(
    typeof sdk?.initialize === "function" &&
      typeof sdk.renderButton === "function",
    "provider-sdk-unavailable",
  );
  const {
    clientId,
    onSuccess,
    onError,
    button,
    useFedCMForButton = false,
  } = options;
  string(clientId, "argument-error");
  requireValue(
    typeof onSuccess === "function" &&
      typeof onError === "function" &&
      typeof container?.appendChild === "function",
    "argument-error",
  );
  const user = target(auth, options);
  const client = googleClient(sdk, clientId, useFedCMForButton);
  const state = random(win.crypto);
  const mount = container.ownerDocument.createElement("div");
  let disposed = false;
  function dispose() {
    disposed = true;
    if (client.active?.state === state) client.active = null;
    mount.remove();
  }
  function click() {
    if (disposed) return;
    client.active = null;
    let finish;
    try {
      finish = auth.beginBrowserExchange("google.com", user);
    } catch (error) {
      onError(error);
      return;
    }
    client.active = {
      state,
      async receive(value) {
        if (disposed) return;
        let result;
        try {
          const token = string(value, "invalid-credential");
          result = await finish(exchange(GoogleAuthProvider.credential(token)));
        } catch (error) {
          if (!disposed) onError(error);
          return;
        }
        if (!disposed) onSuccess(result);
      },
    };
  }
  container.appendChild(mount);
  try {
    sdk.renderButton(mount, {
      type: "standard",
      ...button,
      state,
      click_listener: click,
    });
  } catch {
    dispose();
    throw new AuthError("provider-sdk-unavailable");
  }
  return dispose;
}

async function prepareAppleSignIn(auth, options) {
  const win = browser();
  const sdk = win.AppleID?.auth;
  requireValue(typeof sdk?.signIn === "function", "provider-sdk-unavailable");
  const user = target(auth, options);
  const clientId = string(options.clientId, "argument-error");
  const uri = string(options.redirectURI, "argument-error");
  let url;
  try {
    url = new URL(uri);
  } catch {
    throw new AuthError("invalid-continue-uri");
  }
  requireValue(
    url.protocol === "https:" && !url.username && !url.password && !url.hash,
    "invalid-continue-uri",
  );
  const raw = random(win.crypto),
    state = random(win.crypto);
  // Digest before the click so signIn runs in the original activation task.
  const digest = await win.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(raw),
  );
  const config = {
    clientId,
    redirectURI: uri,
    scope: "name email",
    state,
    nonce: hex(new Uint8Array(digest)),
    usePopup: true,
  };
  let used = false,
    aborted = false,
    cancelPending;
  function cancel() {
    used = true;
    aborted = true;
    cancelPending?.(new AuthError("cancelled-popup-request"));
  }
  async function start() {
    requireValue(!used, "cancelled-popup-request");
    used = true;
    const finish = auth.beginBrowserExchange("apple.com", user);
    let reply;
    try {
      const cancelled = new Promise((_, reject) => {
        cancelPending = reject;
      });
      const result = sdk.signIn(config);
      requireValue(typeof result?.then === "function", "invalid-auth-event");
      reply = await Promise.race([result, cancelled]);
      requireValue(!aborted, "cancelled-popup-request");
      if (reply?.error) throw reply;
    } catch (error) {
      if (error instanceof AuthError) throw error;
      const code = error?.error ?? error;
      throw new AuthError(
        [
          "popup_closed_by_user",
          "user_cancelled_authorize",
          "access_denied",
        ].includes(code)
          ? "popup-closed-by-user"
          : "invalid-auth-event",
      );
    } finally {
      cancelPending = undefined;
    }
    const authorization = reply?.authorization;
    requireValue(authorization?.state === state, "invalid-auth-event");
    const credential = new OAuthProvider("apple.com").credential({
      idToken: string(authorization.id_token, "invalid-credential"),
      rawNonce: raw,
    });
    return finish(exchange(credential));
  }
  return { start, cancel };
}
module.exports = { renderGoogleButton, prepareAppleSignIn };
