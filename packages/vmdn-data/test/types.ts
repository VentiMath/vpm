import data = require("vmdn-data");
import properties = require("vmdn-data/css/properties.json");
const grammar: string = properties.display.syntax;
const font: string | undefined =
  data.css.atRules["@font-face"].descriptors?.src.syntax;
// @ts-expect-error No compatibility metadata is shipped
properties.width.browsers;
