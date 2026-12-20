import { initializeApp } from "@firebase/app";
import {
  initializeAuth,
  connectAuthEmulator,
  inMemoryPersistence,
  signInWithCustomToken,
  signOut,
} from "@firebase/auth";
import {
  getStorage,
  ref,
  connectStorageEmulator,
  uploadBytesResumable,
} from "@firebase/storage";
async function run() {
  const app = initializeApp({
    apiKey: "test",
    projectId: "demo-local",
    storageBucket: "demo-local.appspot.com",
  });
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  connectAuthEmulator(auth, location.origin, { disableWarnings: true });
  const storage = getStorage(app);
  connectStorageEmulator(storage, location.hostname, Number(location.port));
  await signInWithCustomToken(auth, "fixture");
  const states = [];
  async function attempt(size, type = "image/png") {
    const file = new File([new Uint8Array(size).fill(42)], "pass.png", {
      type,
    });
    try {
      const result = await uploadBytesResumable(
        ref(storage, "trip-uploads/fixture/pass.png"),
        file,
        { contentType: file.type },
      );
      states.push(result.state);
    } catch (e) {
      states.push(e.code);
    }
  }
  await attempt(128);
  await attempt(5242879);
  await attempt(5242880);
  await attempt(128, "text/plain");
  await signOut(auth);
  await attempt(128);
  return { states };
}
run()
  .catch((error) => ({ error: String(error) }))
  .then((result) =>
    fetch("/report", { method: "POST", body: JSON.stringify(result) }),
  );
