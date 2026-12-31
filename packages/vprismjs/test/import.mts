import Prism, { type Grammar, highlightElement, tokenize } from "vprismjs";
import "vprismjs/components/prism-tsx";
const g: Grammar = Prism.languages.tsx;
const result: string = Prism.highlight("const i=0", g, "tsx");
highlightElement(document.createElement("pre"), false, function () {
  this.classList.add("done");
});
tokenize(result, g);
import { lightTheme, darkTheme } from "vprismjs/themes";
import * as Manual from "vprismjs";
const theme: string = matchMedia("(prefers-color-scheme: dark)").matches
  ? darkTheme
  : lightTheme;
const style = document.createElement("style");
style.textContent = theme;
function render(code: string, lang: string): string {
  const grammar: Grammar = Manual.languages[lang] ?? Prism.languages.tsx;
  return Manual.highlight(code, grammar, lang);
}
render("let x=1", "typescript");
Manual.highlightElement(document.createElement("code"), false);
const registered: Grammar[] = [
  Manual.languages.ts,
  Manual.languages.diff,
  Manual.languages.javascript,
  Manual.languages.css,
];
// @ts-expect-error only registered grammars can be passed to the renderer
Prism.highlight("true", { name: "json" }, "json");
// @ts-expect-error unregistered names need a fallback
const missing: Grammar = Prism.languages.python;
// @ts-expect-error UI must supply an element, not the HTML source
Manual.highlightElement("<code>");
// @ts-expect-error this archive must compile in isolation without the upstream types
import type { Grammar as Legacy } from "prismjs";
