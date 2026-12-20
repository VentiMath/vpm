# vfirebase-auth

An independent modular Firebase web client for explicit-app sign-in, session
restoration, account linking and token consumers. No runtime npm dependencies.
Firebase Identity Toolkit and Secure Token remain the identity services.

**Integration status** — local client, browser and application checks pass.
Web popup adoption requires a same-origin callback and a staging check with
both providers. This package is not a drop-in replacement for Firebase's
hosted popup handler.

```ts
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence,
  browserSessionPersistence, browserPopupRedirectResolver,
  GoogleAuthProvider, signInWithPopup
} from "vfirebase-auth";

const auth = initializeAuth(app, {
  persistence: [
    indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence
  ],
  popupRedirectResolver: browserPopupRedirectResolver
});

const stop = auth.onAuthStateChanged(user => updateAccount(user?.uid));
await signInWithPopup(auth, new GoogleAuthProvider());
stop();
```

Use a single Auth implementation per app. Import all Auth callers from the
same package. The client registers the Auth token provider used by Storage.
Omit the popup resolver on native builds that return provider credentials.

## Supported paths

- Anonymous guests, email and password, and custom-token sign-in.
- Google ID and access tokens, and Apple identity tokens with their original
  raw nonce. An incomplete native credential fails before sending a request.
- Google and Apple account linking. A fresh account lookup checks the linked
  providers, and the resulting user must match the existing account.
- Auth state and token observers, sign-out, token refresh, and
  `getIdTokenResult(true)` for UI claims. Enforce privileges on the server.
- In-memory sessions, IndexedDB, local and session storage, plus same-origin
  session updates for shared stores. Signing out cancels outstanding work.
  Concurrent requests for a new token share one refresh.

## Web popup setup

Serve `handleAuthCallback(request)` from `vfirebase-auth/callback` at the
exact path `/vfirebase-auth/callback` on the app's HTTPS origin. The handler
takes a Web Request and returns a Web Response. Route GET and form POST to
it before any single-page app fallback. Avoid recording callback payloads
or query strings in access logs.

Register that return URL with each provider, enable it in the Firebase
project and include the origin in the app's allowed domains. The popup uses
[accounts.createAuthUri](https://cloud.google.com/identity-platform/docs/reference/rest/v1/accounts/createAuthUri)
and passes the response and originating session ID to
[accounts.signInWithIdp](https://cloud.google.com/identity-platform/docs/reference/rest/v1/accounts/signInWithIdp).
The opener reads the same-origin return document and checks the returned
state. The browser test covers a Google-style query, an Apple-style form
post and a mismatched state with synthetic provider pages.

Before switching the web app, verify sign-in, linking, cancellation and return
navigation with real Google and Apple accounts in staging. Check provider
registration, browser isolation headers and session continuity on a native
device. The local checks do not confirm that a deployed origin is authorized.

## Boundaries

Explicit app only. No redirect mode, phone authentication, MFA completion,
email action links, account creation by password, password reset, tenant
selection, recaptcha challenge flow or compat namespace. A project requiring
additional challenges needs a separate integration check.

[Fixture and browser checks](../../scripts/firebase-client-conformance/README.md#modular-authentication)
 · [Isolated measurements](bench/results/README.md)
