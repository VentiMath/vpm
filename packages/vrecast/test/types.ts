import recast = require("vrecast");
declare const parser: recast.Parser;
const file = recast.parse("const x=1", { parser });
recast.visit(file, {
  visitNode(path) {
    this.traverse(path);
  },
});
const code: string = recast.print(new recast.types.NodePath(file)).code;
// @ts-expect-error the caller supplies a parser
recast.parse("var x;");
