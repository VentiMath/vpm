# vfirebase-auth

An independent modular Firebase web client for explicit-app sign-in, session
restoration, account linking and token consumers. No runtime npm dependencies.
Firebase Identity Toolkit and Secure Token remain the identity services.

Google Identity Services and Sign in with Apple JS can supply browser ID tokens
directly. This path needs no `/vfirebase-auth/callback` route. The separate
[popup fallback](#web-popup-setup) still uses that route. Local checks simulate
the providers. Staging verification with both providers remains open.

Use one Auth implementation per app. Import all Auth callers from the
same package. The client registers the Auth token provider used by Storage.
Native clients can keep their existing `signInWithCredential` and
`linkWithCredential` calls.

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

## Direct browser tokens

Initialize Auth once and wait for session restoration before showing the
controls. The application owns script loading, user consent and the site's
content security policy. The browser entry loads no third-party scripts.
Use HTTPS and keep service secrets out of the bundle.

```ts
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence,
  browserSessionPersistence, browserPopupRedirectResolver
} from "vfirebase-auth";
import { renderGoogleButton, prepareAppleSignIn } from "vfirebase-auth/browser";

const auth = initializeAuth(app, {
  persistence: [
    indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence
  ],
  // Include only when the optional callback route is deployed.
  popupRedirectResolver: browserPopupRedirectResolver
});
await auth.authStateReady();
```

### Google

Load `https://accounts.google.com/gsi/client` first. Register the site's
JavaScript origin for the Firebase project's **web** OAuth client. Use
[Google's rendered button](https://developers.google.com/identity/gsi/web/reference/js-reference)
in a dedicated container. Google provides no API for starting its button flow
from a custom click. The first mount initializes GIS once for the page. Use the
same client ID and FedCM setting for all mounts and let this helper own GIS
initialization.

```ts
const dispose = renderGoogleButton(auth, googleContainer, {
  clientId: googleWebClientId,
  useFedCMForButton: true,
  button: { text: "continue_with", theme: "outline" },
  onSuccess: handleResult,
  onError: showAuthError
});
// Call dispose() on unmount or before replacing this control.
```

The button sends its ID token to Firebase. Unsolicited callbacks, stale
button states and replies to unmounted controls are ignored. Google may
dismiss its UI without calling back. Keep the button available for retry.

### Apple

Load `https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js`
and configure the web Services ID, domain and HTTPS return URI
[with Apple](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web/).
Use the exact registered return URI even in popup mode. Prepare a new action
before enabling the button. Call `start()` immediately in the click handler
so the browser still recognizes the user gesture.

```ts
const attempt = await prepareAppleSignIn(auth, {
  clientId: appleServicesId,
  redirectURI: appleReturnUrl
});
appleButton.onclick = () => {
  appleButton.disabled = true;
  void attempt.start().then(handleResult, showAuthError);
};
// On teardown, clear the handler and call attempt.cancel().
// Prepare a fresh action before re-enabling the button for a retry.
```

Each action uses fresh state and a random nonce. Apple receives the SHA-256
digest. After checking the returned state, the client sends the token and
original nonce to Firebase for [validation](https://firebase.google.com/docs/auth/web/apple).
Cancellation discards a pending answer. It cannot revoke a request already
submitted to Firebase.

### Linking and fallback

For linking, supply `linkTo: currentUser` to either helper after the user
chooses to connect a provider. Obtain any required consent for associating
identifying details with an Apple relay account. An explicitly missing or
stale user is an error. Omit `linkTo` for sign-in. A successful link returns
the existing user with updated provider data. Handle credential conflicts
without switching accounts.

Both helpers report `auth/provider-sdk-unavailable` when the relevant SDK
is absent. Each setup can fail before there is a button to click. Handle setup
errors as well as completion errors. Offer a separate user-initiated popup
when the fallback is configured. Cancellation, credential errors and
state mismatches never trigger a second sign-in automatically.

## Web popup setup

Configure `browserPopupRedirectResolver` during initialization. Call
`signInWithPopup(auth, provider)` or `linkWithPopup(currentUser, provider)`
from a fresh user gesture. For Google use `new GoogleAuthProvider()`. For
Apple use `new OAuthProvider("apple.com").addScope("email").addScope("name")`.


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
