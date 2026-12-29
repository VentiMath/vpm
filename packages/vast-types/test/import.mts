import api, { type SyntaxNode, builders, visit, NodePath } from "vast-types";
const el: SyntaxNode = builders.jsxElement(
  builders.jsxOpeningElement(builders.jsxIdentifier("Widget"), [], true),
);
visit(el, {
  visitNode(path) {
    this.traverse(path);
  },
});
api.namedTypes.JSXElement.assert(new NodePath(el).node);
