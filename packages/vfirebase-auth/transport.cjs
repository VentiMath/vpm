"use strict";
const codes = {
  INVALID_LOGIN_CREDENTIALS: "invalid-credential",
  INVALID_PASSWORD: "wrong-password",
  EMAIL_NOT_FOUND: "user-not-found",
  INVALID_EMAIL: "invalid-email",
  USER_DISABLED: "user-disabled",
  INVALID_ID_TOKEN: "user-token-expired",
  TOKEN_EXPIRED: "user-token-expired",
  INVALID_REFRESH_TOKEN: "user-token-expired",
  USER_NOT_FOUND: "user-token-expired",
  INVALID_GRANT: "user-token-expired",
  INVALID_CUSTOM_TOKEN: "invalid-custom-token",
  CREDENTIAL_MISMATCH: "custom-token-mismatch",
  FEDERATED_USER_ID_ALREADY_LINKED: "credential-already-in-use",
  EMAIL_EXISTS: "email-already-in-use",
  OPERATION_NOT_ALLOWED: "operation-not-allowed",
  TOO_MANY_ATTEMPTS_TRY_LATER: "too-many-requests",
  INVALID_IDP_RESPONSE: "invalid-credential",
  INVALID_NONCE: "missing-or-invalid-nonce",
  MISSING_PASSWORD: "missing-password",
};
class AuthError extends Error {
  constructor(code) {
    super(`Firebase: Error (auth/${code}).`);
    this.code = "auth/" + code;
    this.name = "FirebaseError";
  }
}
function requireValue(value, code = "internal-error") {
  if (!value) throw new AuthError(code);
  return value;
}
// Decode display claims only. Identity Toolkit validates the session, and the
// backend must authorize operations using the signed token.
const utf8 = new TextDecoder("utf-8", { fatal: true });
function claimsOf(token) {
  try {
    const part = token.split(".")[1];
    let bytes;
    if (Uint8Array.fromBase64) {
      bytes = Uint8Array.fromBase64(part, { alphabet: "base64url" });
    } else {
      const raw = atob(part.replaceAll("-", "+").replaceAll("_", "/"));
      bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    }
    const claims = JSON.parse(utf8.decode(bytes));
    if (claims && typeof claims === "object") return claims;
  } catch {}
  throw new AuthError("invalid-user-token");
}
function tokenResult(token) {
  const c = claimsOf(token),
    date = (seconds) => new Date(1000 * requireValue(seconds)).toUTCString();
  return {
    token,
    claims: c,
    authTime: date(c.auth_time),
    issuedAtTime: date(c.iat),
    expirationTime: date(c.exp),
    signInProvider: c.firebase?.sign_in_provider ?? null,
    signInSecondFactor: c.firebase?.sign_in_second_factor ?? null,
  };
}
function tokens(response, uid) {
  const accessToken = requireValue(
    response.idToken || response.id_token || response.access_token,
  );
  const refreshToken = requireValue(
    response.refreshToken || response.refresh_token,
  );
  const lifetime = Number(response.expiresIn ?? response.expires_in);
  requireValue(
    typeof accessToken === "string" &&
      typeof refreshToken === "string" &&
      Number.isFinite(lifetime) &&
      lifetime > 0,
  );
  requireValue(claimsOf(accessToken).sub === uid, "user-mismatch");
  return {
    accessToken,
    refreshToken,
    expirationTime: Date.now() + lifetime * 1000,
  };
}
function transport(app) {
  let base = "https://",
    started = false;
  return {
    emulator(url) {
      requireValue(!started, "emulator-config-failed");
      const parsed = new URL(url);
      requireValue(
        /^https?:$/.test(parsed.protocol) &&
          !parsed.username &&
          !parsed.password,
        "invalid-emulator-scheme",
      );
      base = parsed.origin + "/";
    },
    async send(method, data) {
      started = true;
      const refresh = method === "token";
      const target = refresh
        ? "securetoken.googleapis.com/v1/token"
        : "identitytoolkit.googleapis.com/v1/accounts:" + method;
      const headers = {
        "Content-Type": refresh
          ? "application/x-www-form-urlencoded"
          : "application/json",
      };
      if (app.options.appId) headers["X-Firebase-gmpid"] = app.options.appId;
      const check = app.container
        .getProvider("app-check-internal")
        .getImmediate({ optional: true });
      if (check) {
        const attestation = await check.getToken();
        if (attestation?.token)
          headers["X-Firebase-AppCheck"] = attestation.token;
      }
      const controller = new AbortController(),
        timer = setTimeout(() => controller.abort(), 30000);
      let response, result;
      try {
        response = await fetch(
          base + target + "?key=" + encodeURIComponent(app.options.apiKey),
          {
            method: "POST",
            redirect: "error",
            credentials: "omit",
            signal: controller.signal,
            headers,
            body: refresh
              ? new URLSearchParams(data).toString()
              : JSON.stringify(data),
          },
        );
        result = await response.json();
      } catch {
        throw new AuthError("network-request-failed");
      } finally {
        clearTimeout(timer);
      }
      if (!response.ok || result?.error) {
        const key = String(result?.error?.message || "").split(/[: ]/)[0];
        throw new AuthError(
          Object.hasOwn(codes, key)
            ? codes[key]
            : response.status === 429
              ? "too-many-requests"
              : response.status >= 500
                ? "network-request-failed"
                : "internal-error",
        );
      }
      requireValue(result && typeof result === "object");
      if (result.needConfirmation)
        throw new AuthError("account-exists-with-different-credential");
      if (result.mfaPendingCredential)
        throw new AuthError("multi-factor-auth-required");
      return result;
    },
  };
}
module.exports = {
  claimsOf,
  AuthError,
  requireValue,
  tokenResult,
  tokens,
  transport,
};
