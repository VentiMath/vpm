import firebase from "@firebase/app-compat";
import { registerVersion, setLogLevel } from "@firebase/app";

const app = firebase.initializeApp(
  { projectId: "demo-client", appId: "1:1:web:1" },
  "logger-check",
);
const records = [app.name];
const warn = console.warn;
console.warn = (...args) => records.push(["console", ...args.slice(1)]);
try {
  firebase.setLogLevel("silent");
  firebase.onLog(
    ({ type, level, message }) => records.push([type, level, message]),
    { level: "warn" },
  );
  registerVersion("invalid name", "1.0.0");
  firebase.onLog(null);
  setLogLevel("warn");
  firebase.registerVersion("another name", "1.0.0");
  firebase.setLogLevel("silent");
  registerVersion("suppressed name", "1.0.0");
} finally {
  console.warn = warn;
}
document.body.textContent = encodeURIComponent(JSON.stringify(records));
