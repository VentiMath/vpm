import api, { type File, parse, print, types } from "vrecast";
const tree: File = parse("x", {
  parser: {
    parse(source) {
      return { type: "Program", body: [], start: 0, end: source.length };
    },
  },
});
print(tree, { quote: "single" });
api.print(types.builders.identifier("x"));
// @ts-expect-error invalid string quote style
print(tree, { quote: "template" });
