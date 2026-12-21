import parser = require("vpostcss-selector-parser");
const ast: parser.Root = parser().astSync("p::before, pre::before", {
  maxNestingDepth: 8,
});
const suffix = parser.selector();
for (const sel of ast.nodes) {
  const node = sel.last;
  if (node?.type === "pseudo" && node.value.startsWith("::")) {
    suffix.prepend(node.remove());
  }
}
const result: string = parser((root) =>
  root.first?.append(parser.pseudo({ value: "::after" })),
).processSync("span");
const rebuilt: parser.Root = parser.root({ nodes: [suffix] });
void [result, rebuilt];
// @ts-expect-error a selector cannot contain another selector directly
suffix.append(parser.selector());
// @ts-expect-error the parser accepts only CSS text
parser().astSync({ selector: "li" });
// @ts-expect-error lossy formatting is outside the caller contract
parser().astSync("p", { lossless: false });
