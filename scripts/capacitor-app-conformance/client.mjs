import host from "../capacitor-core-conformance/startup.mjs";
import { App } from "@capacitor/app";
import exercise from "./exercise.cjs";
function show(data) {
  document.body.textContent = encodeURIComponent(JSON.stringify(data));
}
exercise(App, host, HOST_PLATFORM).then(show, (err) =>
  show({ error: String(err), stack: err.stack }),
);
