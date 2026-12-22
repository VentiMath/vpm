import { tokenize } from "vcsstools-css-tokenizer";
import {
  parseCommaSeparatedListOfComponentValues,
  replaceComponentValues,
  isCommentNode,
  walk,
  stringify,
} from "vcsstools-css-parser-algorithms";
const lists = parseCommaSeparatedListOfComponentValues(
  tokenize({ css: "var(--x, 3), b" }),
);
walk(
  lists[0],
  ({ state }) => {
    if (state) state.visits++;
  },
  { visits: 0 },
);
const out: string = stringify(
  replaceComponentValues(lists, (node) => (isCommentNode(node) ? [] : node)),
);
