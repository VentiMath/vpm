import data, { css, type Entry } from "vmdn-data";
import definitions from "vmdn-data/css/syntaxes.json" with { type: "json" };
const entry: Entry = definitions["grid-line"];
const x: string = css.properties["color"].syntax;
const syntax: string = data.css.atRules["@media"].syntax;
