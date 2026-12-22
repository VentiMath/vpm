import Tree from "vsymbol-tree";
const t = new Tree<{ id: number }>("example");
const item = t.initialize({ id: 1 });
const first: number | undefined = t.firstChild(item)?.id;
const ids: number[] = [...t.treeIterator(item, { reverse: true })].map(
  (o) => o.id,
);
// @ts-expect-error an item needs an id
t.appendChild(item, {});
