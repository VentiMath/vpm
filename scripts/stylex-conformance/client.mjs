import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { panel } from "./sample.jsx";
import css from "@astryxdesign/core/astryx.css" with { type: "text" };
const sheet = document.createElement("style");
sheet.textContent = css;
document.head.append(sheet);
const host = document.createElement("div");
document.body.append(host);
let clicks = 0;
const root = createRoot(host);
const scenes = [];
let button;
for (const i of [0, 4, 2, 3, 9, 1, 0]) {
  flushSync(() => root.render(panel(i, () => clicks++)));
  const current = host.querySelector("button");
  const stack = host.firstElementChild,
    computed = getComputedStyle(stack);
  if (!button) {
    button = current;
    button.focus();
  }
  current.click();
  scenes.push({
    html: host.innerHTML,
    direction: computed.flexDirection,
    layout: computed.display,
    variable: computed.getPropertyValue("--scaleX"),
    same: current === button,
    focused: document.activeElement === current,
    clicks,
  });
}
flushSync(() => root.unmount());
document.body.textContent = encodeURIComponent(JSON.stringify(scenes));
