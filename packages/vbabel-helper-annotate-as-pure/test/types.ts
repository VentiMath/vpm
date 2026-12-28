import api = require("vbabel-helper-annotate-as-pure");
const node = { type: "CallExpression", arguments: [] };
const result: void = api.default(node);
api.default({ node, removed: false });
api.default({ node: null });
// @ts-expect-error missing node
api.default({});
