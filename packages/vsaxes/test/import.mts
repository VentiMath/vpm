import { SaxesParser } from "vsaxes";
const parser = new SaxesParser();
parser.on("opentag", (t) => t.attributes.a.toUpperCase());
parser.write("<x/>").close();
