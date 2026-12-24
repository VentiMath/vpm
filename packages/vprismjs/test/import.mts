import Prism, { type Grammar, highlightElement, tokenize } from "vprismjs";
import "vprismjs/components/prism-tsx";
const g: Grammar = Prism.languages.tsx;
const result: string = Prism.highlight("const i=0", g, "tsx");
highlightElement(document.createElement("pre"), false, function () {
  this.classList.add("done");
});
tokenize(result, g);
