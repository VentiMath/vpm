export interface Node {
  readonly type: string;
}
export interface MethodPath {
  readonly node: Node & { readonly kind?: string; readonly static?: boolean };
  traverse: Function;
}
export interface BoundaryPath {
  readonly node: Node & { readonly computed?: boolean };
  get(name: "key"): unknown;
  skip(): void;
  requeue: Function;
}
export interface ReplaceOptions<T extends Node = Node> {
  methodPath: MethodPath;
  file: {
    addHelper(name: "superPropGet" | "superPropSet" | "toPropertyKey"): Node;
  };
  objectRef?: T;
  getObjectRef?(): T;
  superRef?: Node;
  getSuperRef?(): Node | undefined;
  refToPreserve?: Node & { readonly name: string };
  constantSuper?: boolean;
  isLoose?: boolean;
}
export default class ReplaceSupers<T extends Node = Node> {
  constructor(
    options: ReplaceOptions<T> & ({ objectRef: T } | { getObjectRef(): T }),
  );
  readonly methodPath: MethodPath;
  readonly isStatic: boolean;
  readonly isPrivateMethod: boolean;
  readonly isDerivedConstructor: boolean;
  readonly constantSuper: boolean | undefined;
  readonly file: ReplaceOptions["file"];
  readonly opts: ReplaceOptions<T>;
  getObjectRef(): T;
  getSuperRef(): Node | undefined;
  replace(): void;
}
export declare function skipAllButComputedKey(path: BoundaryPath): void;
export declare const environmentVisitor: {
  FunctionParent(
    path: BoundaryPath & { isArrowFunctionExpression(): boolean },
  ): void;
  Property(path: BoundaryPath & { isObjectProperty(): boolean }): void;
};
