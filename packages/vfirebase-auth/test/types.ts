import * as api from "vfirebase-auth";
declare const app: {
  readonly name: string;
  readonly options: { apiKey: string };
};
const auth = api.initializeAuth(app, {
  persistence: [
    api.indexedDBLocalPersistence,
    api.browserLocalPersistence,
    api.browserSessionPersistence,
  ],
  popupRedirectResolver: api.browserPopupRedirectResolver,
});
auth.onAuthStateChanged(async (user) => {
  if (!user) return;
  const token: string = await user.getIdToken();
  const flag =
    (await user.getIdTokenResult(true)).claims.canImpersonate === true;
  const providers: string[] = user.providerData.map((p) => p.providerId);
  void [flag, token, providers];
})();
const apple = new api.OAuthProvider("apple.com")
  .addScope("email")
  .addScope("name");
const device = apple.credential({ idToken: "fixture", rawNonce: "nonce" });
const login: Promise<api.UserCredential> = api.signInWithCredential(
  auth,
  device,
);
login.then((result) =>
  api.linkWithPopup(result.user, new api.GoogleAuthProvider()),
);
// @ts-expect-error the application supplies its initialized app
api.initializeAuth();
// @ts-expect-error linking requires a signed-in user
api.linkWithCredential(auth, device);

import { handleAuthCallback } from "vfirebase-auth/callback";
const route: typeof handleAuthCallback = handleAuthCallback;
void route;

import { renderGoogleButton, prepareAppleSignIn } from "vfirebase-auth/browser";
declare const buttonHost: Parameters<typeof renderGoogleButton>[1];
const dispose: api.Unsubscribe = renderGoogleButton(auth, buttonHost, {
  clientId: "web-client",
  button: { theme: "outline", text: "continue_with" },
  onError(error) {
    void error;
  },
  onSuccess({ user }) {
    void prepareAppleSignIn(auth, {
      clientId: "service-id",
      redirectURI: "https://example.test/auth",
      linkTo: user,
    }).then((attempt) => {
      const start: () => Promise<api.UserCredential> = attempt.start;
      void start;
      attempt.cancel();
    });
  },
});
dispose();
// @ts-expect-error require a registered return URL
void prepareAppleSignIn(auth, { clientId: "service" });
void prepareAppleSignIn(auth, {
  clientId: "service",
  redirectURI: "https://example.test/",
  // @ts-expect-error cannot link without a real user
  linkTo: null,
});
