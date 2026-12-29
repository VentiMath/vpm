import b = require("vbabel-core");
const tree = b.parseSync("let x=1");
if (tree) b.transformFromAstSync(tree, "let x=1", { sourceMaps: "both" });
// @ts-expect-error filesystem configuration discovery is unsupported
b.transformSync("x", { babelrc: true });
