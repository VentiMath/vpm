import firebase from "./compat-entry.js";
import "@firebase/auth-compat";
import "@firebase/database-compat";
import "@firebase/firestore-compat";
import "@firebase/storage-compat";
import type { UserCredential } from "@firebase/auth-types";

const app = firebase.initializeApp({
  projectId: "demo",
  storageBucket: "demo.appspot.com",
});
const auth = firebase.auth(app);
auth.useEmulator("http://localhost:9099");
const apple = new firebase.auth.OAuthProvider("apple.com");
apple.addScope("email");
const google = new firebase.auth.GoogleAuthProvider();
const credential = firebase.auth.GoogleAuthProvider.credential("id", null);
export const signIn = (): Promise<UserCredential> =>
  auth.signInWithCredential(credential);
export const signInWithApple = () =>
  auth.signInWithCredential(
    apple.credential({ idToken: "example", rawNonce: "local" }),
  );
export const watch = auth.onAuthStateChanged((user) => {
  if (user) {
    user.getIdToken().then((token) => token.trim());
    user.providerData.map((entry) => entry?.providerId);
    user.linkWithPopup(google);
  }
});
firebase.firestore(app).collection("demo");
if (!firebase.storage) throw new Error("Storage must be registered");
const bucket = firebase.storage(app);
export async function uploadBoardingPass(
  file: File,
  tripId: string,
  filename: string,
  update: (patch: { boardingPassOutboundPath: string }) => Promise<void>,
) {
  const path = `trip-uploads/${tripId}/${filename}`;
  await bucket.ref(path).put(file, { contentType: file.type });
  await update({ boardingPassOutboundPath: path });
}

const db = firebase.firestore(app);
const ranks: firebase.firestore.Query = db
  .collection("placements")
  .orderBy("rank")
  .limit(20);
export const unwatch = ranks.onSnapshot(
  (page) => page.docs.map((row) => row.data()),
  (err) => err.code,
);
export function edit(id: string) {
  const form = db.collection("registration").doc(id);
  return db.runTransaction(async (tx) => {
    const stored = await tx.get(form);
    if (!stored.exists) throw new Error("Missing registration");
    const next = Number(stored.data()?.version) + 1;
    const stamp = firebase.firestore.FieldValue.serverTimestamp();
    tx.update(form, { version: next, updatedAt: stamp });
    tx.set(form.collection("versions").doc(), {
      version: next,
      changedAt: stamp,
    });
    return next;
  });
}
export async function prefer(tag: string) {
  const prefs: firebase.firestore.CollectionReference =
    db.collection("preferences");
  const prior = await prefs.where("tag", "==", tag).get();
  const batch = db.batch();
  if (prior.empty) batch.set(prefs.doc(), { tag, preference: "show" });
  else batch.update(prior.docs[0].ref, { preference: "show" });
  await batch.commit();
}
