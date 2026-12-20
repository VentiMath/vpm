import host from "./startup.mjs";
import * as api from "@capacitor/core";
import { App } from "@capacitor/app";
import exercise from "./exercise.cjs";
function display(trace) {
  document.body.textContent = encodeURIComponent(JSON.stringify(trace));
}
exercise(api, host, App).then(display, (err) =>
  display({ error: String(err), stack: err.stack }),
);
