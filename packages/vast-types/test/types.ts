import tree = require("vast-types");
const id = tree.builders.identifier("badge");
tree.visit(tree.builders.expressionStatement(id), {
  visitIdentifier(p) {
    if (tree.namedTypes.Identifier.check(p.value)) p.value.name = "label";
    return false;
  },
});
const child = new tree.NodePath(id).get("name");
child.scope?.lookup("label");
// @ts-expect-error invalid input
tree.builders.jsxIdentifier(9);
// @ts-expect-error builder outside the supported subset
tree.builders.classMethod();
