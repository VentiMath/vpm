import traverse, { type Node, Scope } from "vbabel-traverse";
declare const tree: Node;
traverse(tree, {
  Identifier(p) {
    const scope: Scope = p.scope;
    scope.getBinding("ref")?.referencePaths[0].skip();
  },
});
