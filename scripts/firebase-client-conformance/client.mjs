import firebase from "@firebase/app-compat";
import "@firebase/auth-compat";
import "@firebase/firestore-compat";
import "@firebase/database-compat";
import "@firebase/storage-compat";
import { getApp, registerVersion } from "@firebase/app";
import { getAuth } from "@firebase/auth";
import { getFirestore } from "@firebase/firestore";
import { getModularInstance } from "@firebase/util";

// No sign-in, reads, writes or emulator connections. The page forbids network requests.
const app = firebase.initializeApp(
  {
    projectId: "demo-local",
    appId: "1:1:web:1",
    apiKey: "fixture",
    databaseURL: "https://demo-local.firebaseio.com",
    storageBucket: "demo-local.appspot.com",
  },
  "check",
);
const modular = getApp("check");
const events = [];
firebase.setLogLevel("silent");
firebase.onLog(({ level }) => events.push(level), { level: "warn" });
registerVersion("invalid name", "1.0.0");
firebase.onLog(null);
registerVersion("no callback", "1.0.0");
const auth = app.auth(),
  db = app.firestore();
const doc = db.collection("pages").doc("demo");
const batch = db.batch();
batch.set(doc, { title: "algebra" });
const result = {
  app: app.name,
  events,
  sameAuth: getAuth(modular) === getModularInstance(auth),
  sameStore:
    getFirestore(modular).app === modular &&
    getFirestore(modular) === getFirestore(modular) &&
    db.app === app &&
    app.firestore() === db,
  sameWrapper: getFirestore(modular) === getModularInstance(db),
  signedOut: auth.currentUser === null,
  doc: doc.path,
  database: app.database().ref("notes").child("demo").key,
  storage: app.storage().ref("notes/demo.txt").fullPath,
  binary: firebase.firestore.Blob.fromUint8Array(
    new Uint8Array([0, 255, 1]),
  ).toBase64(),
};
document.body.textContent = encodeURIComponent(JSON.stringify(result));
