import { DOMSelector, type CheckResult } from "vasamuzakjp-dom-selector";
declare const window: { document: { documentElement: { id: string } } };
const query = new DOMSelector(window);
const hit: CheckResult = query.check(
  ":dir(ltr)",
  window.document.documentElement,
);
const first: string | undefined = query.querySelector(
  "input",
  window.document,
)?.id;
const all: string[] = query
  .querySelectorAll("input", window.document)
  .map((e) => e.id);
query.clear();
