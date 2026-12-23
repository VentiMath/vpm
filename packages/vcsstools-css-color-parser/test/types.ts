import parser = require("vcsstools-css-color-parser");
const v: parser.ColorData = {
  colorNotation: parser.ColorNotation.RGB,
  channels: [1, 0, 0],
  alpha: 1,
  syntaxFlags: new Set([parser.SyntaxFlag.NamedColor]),
};
const serialized: string = parser.computedValue(v);
// @ts-expect-error raw strings must first be parsed
parser.color("red");
