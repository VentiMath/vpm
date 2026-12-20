import type { FirebaseNamespace } from "vfirebase-app-types";
import type { AuthNamespace, User, FirebaseAuth } from "vfirebase-auth-types";
declare const sdk: FirebaseNamespace;
const providers: AuthNamespace = sdk.auth!;
const auth: FirebaseAuth = providers(sdk.app("other"));
auth.onAuthStateChanged({
  next(user) {
    // @ts-expect-error object observers also receive null
    user.uid;
    user?.uid.toUpperCase();
  },
});
auth.onIdTokenChanged({
  next: (user) => user?.isAnonymous,
  error: (e) => e.code.toUpperCase(),
});
// @ts-expect-error replace a user through the SDK instead
auth.currentUser = null;
// @ts-expect-error the raw nonce is only a credential input
providers.GoogleAuthProvider.credential({ rawNonce: "example" });
declare const user: User;
user.getIdTokenResult().then(({ claims }) => {
  // @ts-expect-error custom claims need a type check
  claims.role.trim();
  if (typeof claims.role === "string") claims.role.trim();
});

new providers.RecaptchaVerifier(document.createElement("div"));
new providers.RecaptchaVerifier("fixture");
// @ts-expect-error a plain data object is not a DOM element
new providers.RecaptchaVerifier({ id: "fixture" });
