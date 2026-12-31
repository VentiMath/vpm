import Prism = require("vprismjs");
const grammar: Prism.Grammar = Prism.languages.json;
const html: string = Prism.highlight("true", grammar, "json");
Prism.highlightElement(document.body);
import styles = require("vprismjs/themes");
const style: string = styles.lightTheme;
const known: Prism.Grammar = Prism.languages.webmanifest;
// @ts-expect-error not every name has a built-in grammar
const unknown: Prism.Grammar = Prism.languages.csharp;
// @ts-expect-error style strings are not CSS module objects
styles.darkTheme.keyword;
