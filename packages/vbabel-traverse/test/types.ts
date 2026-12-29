import api = require("vbabel-traverse");
declare const tree: api.Node;
api.default(tree, {
  CallExpression(path) {
    path.get("arguments").forEach((a) => a.isIdentifier());
  },
});
// @ts-expect-error Nodes must have a type
api.default({});
