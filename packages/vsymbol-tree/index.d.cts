type Options<T> = {
  array?: T[];
  filter?: (value: T) => boolean;
  thisArg?: unknown;
};
type Direction = { reverse?: boolean };
declare class SymbolTree<T extends object = object> {
  constructor(description?: string);
  static readonly TreePosition: {
    readonly DISCONNECTED: 1;
    readonly PRECEDING: 2;
    readonly FOLLOWING: 4;
    readonly CONTAINS: 8;
    readonly CONTAINED_BY: 16;
  };
  initialize(node: T): T;
  hasChildren(node: T): boolean;
  index(node: T): number;
  childrenCount(node: T): number;
  firstChild(node: T): T | null;
  lastChild(node: T): T | null;
  nextSibling(node: T): T | null;
  previousSibling(node: T): T | null;
  parent(node: T): T | null;
  lastInclusiveDescendant(node: T): T;
  preceding(node: T, options?: { root?: T | null }): T | null;
  following(
    node: T,
    options?: { root?: T | null; skipChildren?: boolean },
  ): T | null;
  childrenIterator(node: T, options?: Direction): IterableIterator<T>;
  treeIterator(node: T, options?: Direction): IterableIterator<T>;
  ancestorsIterator(node: T): IterableIterator<T>;
  nextSiblingsIterator(node: T): IterableIterator<T>;
  previousSiblingsIterator(node: T): IterableIterator<T>;
  childrenToArray(node: T, options?: Options<T>): T[];
  ancestorsToArray(node: T, options?: Options<T>): T[];
  treeToArray(node: T, options?: Options<T>): T[];
  compareTreePosition(left: T, right: T): number;
  appendChild(parent: T, node: T): T;
  prependChild(parent: T, node: T): T;
  insertAfter(reference: T, node: T): T;
  insertBefore(reference: T, node: T): T;
  remove(node: T): T;
}
export = SymbolTree;
