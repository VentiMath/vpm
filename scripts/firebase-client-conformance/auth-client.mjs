import { initializeApp } from "@firebase/app";
import * as auth from "@firebase/auth";
import {
  connectStorageEmulator,
  getStorage,
  ref,
  uploadBytesResumable,
} from "vpm-upload";
const phase = Number(location.search.slice(1)),
  step = phase % 4,
  round = Math.floor(phase / 4);
const report = (result) =>
  fetch("/result", { method: "POST", body: JSON.stringify(result) });
function verify(ok, reason) {
  if (!ok) throw Error(reason);
}
async function run() {
  const app = initializeApp(
    {
      apiKey: "fixture",
      projectId: "demo-local",
      storageBucket: "demo-local.appspot.com",
    },
    "session-" + round,
  );
  const persistence = [
    auth.indexedDBLocalPersistence,
    auth.browserLocalPersistence,
    auth.browserSessionPersistence,
  ][round];
  const client = auth.initializeAuth(app, {
    persistence: [persistence],
    popupRedirectResolver: auth.browserPopupRedirectResolver,
  });
  auth.connectAuthEmulator(client, location.origin, { disableWarnings: true });
  await client.authStateReady();
  if (location.pathname === "/peer") {
    window.peer = client;
    return;
  }
  if (step === 0) {
    verify(!client.currentUser, "fresh");
    await auth.signInWithEmailAndPassword(
      client,
      "demo@example.invalid",
      "synthetic",
    );
  } else if (step === 1) {
    verify(
      client.currentUser?.email === "demo@example.invalid",
      "restore Firebase session",
    );
    if (round < 2) {
      const peer = document.createElement("iframe");
      peer.src = "/peer?" + phase;
      document.body.append(peer);
      const wait = async (predicate) => {
        for (let i = 0; i < 300; i++) {
          if (predicate()) return;
          await new Promise((done) => setTimeout(done, 10));
        }
        throw Error("waiting for second client");
      };
      await wait(() => peer.contentWindow.peer?.currentUser);
      const other = peer.contentWindow.peer;
      const previous = other.currentUser.refreshToken;
      const original = client.currentUser;
      await other.currentUser.getIdToken(true);
      await wait(() => client.currentUser?.refreshToken !== previous);
      verify(original === client.currentUser, "refresh preserves active user");
      await other.signOut();
      await wait(() => client.currentUser === null);
      peer.remove();
    } else {
      await client.currentUser.getIdToken(true);
      await client.signOut();
    }
    const google = new auth.GoogleAuthProvider();
    const { user } = await auth.signInWithPopup(client, google);
    verify(user.providerData[0].providerId === "google.com", "Google login");
    const apple = new auth.OAuthProvider("apple.com")
      .addScope("email")
      .addScope("name");
    const link = await auth.linkWithPopup(user, apple);
    verify(
      link.user === user &&
        user.providerData.some((p) => p.providerId === "apple.com"),
      "Apple link",
    );
    const store = getStorage(app);
    connectStorageEmulator(store, location.hostname, Number(location.port));
    const file = new File([new Uint8Array(275000).fill(7)], "pass.jpg", {
      type: "image/jpeg",
    });
    await uploadBytesResumable(
      ref(store, "trip-uploads/fixture/pass.jpg"),
      file,
      { contentType: file.type },
    );
    await fetch("/wrong-state", { method: "POST" });
    const error = await auth.signInWithPopup(client, google).then(
      () => null,
      (e) => e.code,
    );
    verify(
      error === "auth/invalid-auth-event" && client.currentUser === user,
      "stale callback",
    );
  } else if (step === 2) {
    verify(
      client.currentUser?.providerData.some(
        (p) => p.providerId === "apple.com",
      ),
      "restore VPM session",
    );
    await client.signOut();
  } else verify(client.currentUser === null, "sign-out across reload");
  if (VPM_DIRECT && phase === 3) {
    const { checkDirect } = await import("./auth-direct.mjs");
    await checkDirect(
      auth,
      initializeApp({ apiKey: "fixture", projectId: "demo-local" }, "direct"),
      verify,
    );
  }
  if (phase < 11) location.replace("/?" + (phase + 1));
  else await report({ ok: true });
}
run().catch((e) => report({ phase, error: e.message }));
