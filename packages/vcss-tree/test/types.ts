import tree = require("vcss-tree");
const ast = tree.parse("margin:1em", { context: "declaration" });
tree.walk(ast, {
  enter(n) {
    if (n.type === "Raw") return tree.walk.skip;
  },
});
const text: string = tree.generate(ast);
// @ts-expect-error unsupported context
tree.parse("", { context: "bogus" });
