import type { FirebaseNamespace } from "vfirebase-app-types";
import type {
  FirebaseAuth,
  User,
  UserCredential,
  GoogleAuthProvider,
  OAuthProvider,
  AuthCredential,
  UserInfo,
  IdTokenResult,
} from "vfirebase-auth-types";

declare const sdk: FirebaseNamespace;
const client = sdk.initializeApp({ appId: "demo", projectId: "project" });
const signIn = sdk.auth!;
const auth: FirebaseAuth = signIn();
const same: FirebaseAuth = client.auth!();
auth.useEmulator("http://localhost:9099");
auth.emulatorConfig?.port?.toFixed();
auth.onIdTokenChanged((user) => user?.getIdToken(true));
const detach = auth.onAuthStateChanged(
  (user) => {
    if (!user) return;
    const record: UserInfo = user;
    record.photoURL?.trim();
    user.email?.toLowerCase();
    user.providerData.map((profile) => profile?.providerId);
    user.getIdToken().then((token) => token.toUpperCase());
  },
  (error) => error.message.trim(),
);
detach();

async function signInFlows(
  user: User,
  idToken: string,
  accessToken: string | null,
  rawNonce: string,
) {
  const google: GoogleAuthProvider = new signIn.GoogleAuthProvider();
  const oauth: OAuthProvider = new signIn.OAuthProvider("apple.com");
  oauth.addScope("email");
  oauth.addScope("name");
  const nativeApple = oauth.credential({ idToken, rawNonce });
  const nativeGoogle: AuthCredential = signIn.GoogleAuthProvider.credential(
    idToken,
    accessToken,
  );
  const linked: UserCredential = await user.linkWithCredential(nativeApple);
  await user.linkWithPopup(google);
  if (linked.user?.uid !== user.uid) return;
  const creds: UserCredential[] = await Promise.all([
    auth.signInWithCredential(nativeGoogle),
    auth.signInWithCredential(nativeApple),
    auth.signInWithPopup(google),
    auth.signInWithPopup(oauth),
    auth.signInAnonymously(),
    auth.signInWithEmailAndPassword("demo@example.org", "fixture"),
  ]);
  const result: IdTokenResult = await user.getIdTokenResult();
  return [user.isAnonymous, result.token, creds.map((c) => c.user?.uid)];
}
auth.currentUser?.getIdToken();
auth.signOut();
const apple = new signIn.OAuthProvider("apple.com");
// @ts-expect-error rawNonce is the native nonce string
apple.credential({ rawNonce: false });
// @ts-expect-error a popup provider is not a signed credential
auth.signInWithCredential(new signIn.GoogleAuthProvider());
// @ts-expect-error a Firebase user cannot be used as an email address
auth.signInWithEmailAndPassword(auth.currentUser, "pw");
// @ts-expect-error listeners must accept the signed-out state
auth.onAuthStateChanged((user: User) => user.uid);
// @ts-expect-error currentUser is nullable
auth.currentUser.uid;
// @ts-expect-error Auth requires a URL for emulator routing
auth.useEmulator(9099);
