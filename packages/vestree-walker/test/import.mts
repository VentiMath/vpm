import { walk, asyncWalk, type SyncHandler, type Node } from "vestree-walker";
const enter: SyncHandler = function (node) {
  if (node.type === "Literal") this.skip();
};
const program: Node = { type: "Program", body: [], sourceType: "module" };
walk(program, { enter });
await asyncWalk(program, {
  enter: async function (n, p) {
    if (p) this.remove();
  },
});
walk(
  { type: "Extension", feature: 1 },
  {
    enter(node) {
      if (node.feature === 1) this.skip();
    },
  },
);
// @ts-expect-error ESTree nodes must have a string type
walk({ type: 1 }, {});
