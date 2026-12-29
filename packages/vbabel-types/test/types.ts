import t = require("vbabel-types");
const id: t.Identifier = t.identifier("useState");
const call = t.callExpression(id, [t.numericLiteral(3)]);
const declaration = t.variableDeclarator(t.identifier("x"), call);
t.traverseFast(declaration, (node) => {
  if (t.isIdentifier(node)) node.name = node.name.toUpperCase();
});
const roots: t.Identifier[] = t.getBindingIdentifiers(declaration, true).x;
// @ts-expect-error identifier names cannot be numbers
t.identifier(9);
// @ts-expect-error arguments must be an array
t.callExpression(id, id);
