import { calcFromComponentValues, calc } from "vcsstools-css-calc";
import { tokenize } from "vcsstools-css-tokenizer";
import {
  parseCommaSeparatedListOfComponentValues,
  stringify,
} from "vcsstools-css-parser-algorithms";
const text: string = stringify(
  calcFromComponentValues(
    parseCommaSeparatedListOfComponentValues(tokenize({ css: "min(3px,5px)" })),
  ),
);
calc(text, { globals: new Map([["r", "3"]]) });
