import Tree = require("vsymbol-tree");
const tree = new Tree<{ label: string }>();
const head = tree.initialize({ label: "root" });
const out: string[] = tree
  .treeToArray(head, { filter: (x) => x.label !== "" })
  .map((x) => x.label);
const mask: 4 = Tree.TreePosition.FOLLOWING;
// @ts-expect-error require an object
tree.nextSibling(42);
