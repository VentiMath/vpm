import {
  color,
  serializeRGB,
  type ColorData,
} from "vcsstools-css-color-parser";
import { parseComponentValue } from "vcsstools-css-parser-algorithms";
import { tokenize } from "vcsstools-css-tokenizer";
const node = parseComponentValue(tokenize({ css: "#8ca" }));
if (node) {
  const result: ColorData | false = color(node);
  if (result) serializeRGB(result).getName();
}
