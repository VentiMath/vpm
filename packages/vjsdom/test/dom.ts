import api = require("vjsdom");
const dom = new api.JSDOM("", {
  url: "http://localhost:3000",
  pretendToBeVisual: true,
});
const main: HTMLElement = dom.window.document.body;
const fragment: DocumentFragment = api.JSDOM.fragment("<p>Hello</p>");
main.append(fragment);
const html: string = dom.serialize();
// @ts-expect-error Embedded scripts may not run automatically.
new api.JSDOM("", { runScripts: "dangerously" });

const selector: string = dom.window.CSS.escape(main.id);
const writingMode: string = dom.window.getComputedStyle(main).writingMode;
