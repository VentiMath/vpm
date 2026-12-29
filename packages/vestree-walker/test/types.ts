import walker = require("vestree-walker");
const tree: walker.Node = { type: "Identifier", name: "key" };
const edited: walker.Node | null = walker.walk(tree, {
  enter(node, parent, key, index) {
    if (node.type === "Identifier")
      this.replace({ type: "Identifier", name: node.name.toUpperCase() });
    if (parent && key === "body" && index === 0) this.skip();
    // @ts-expect-error identifiers must have names
    this.replace({ type: "Identifier" });
  },
});
const result: Promise<walker.Node | null> = walker.asyncWalk(tree, {
  async leave() {
    this.remove();
  },
});
