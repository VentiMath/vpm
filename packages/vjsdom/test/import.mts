import api, { JSDOM, VirtualConsole, type DOMWindow } from "vjsdom";
const events = new VirtualConsole().on("jsdomError", console.error);
const win: DOMWindow = new JSDOM("<p>Print</p>", {
  runScripts: "outside-only",
  virtualConsole: events,
}).window;
const node: HTMLParagraphElement | null = win.document.querySelector("p");
const serialized: string = new api.JSDOM().serialize();
win.close();
// @ts-expect-error External resources are intentionally disabled.
new JSDOM("", { resources: "usable" });
