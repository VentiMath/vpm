import Prism = require("vprismjs");
const grammar: Prism.Grammar = Prism.languages.json;
const html: string = Prism.highlight("true", grammar, "json");
Prism.highlightElement(document.body);
