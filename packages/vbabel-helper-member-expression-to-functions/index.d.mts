export interface Node {
  readonly type: string;
}
export interface MemberPath {
  readonly node: Node & { readonly object: Node; readonly property: Node };
  readonly scope: object;
}
export interface Memoiser {
  set(value: Node, variable: Node & { name: string }, position: number): void;
  has(value: Node): boolean;
  get(value: Node): Node | undefined;
}
export interface Services<P extends MemberPath = MemberPath> {
  memoiser: Memoiser;
  handle(path: P, noDocumentAll?: boolean): void;
}
export interface Handlers<
  P extends MemberPath = MemberPath,
  E extends Node = Node,
> {
  get(member: P): E;
  memoise?(member: P, count: number): void;
  set?(member: P, value: E): E;
  simpleSet?(member: P): E;
  destructureSet?(member: P): E;
  boundGet?(member: P): E;
  call?(member: P, args: E[]): E;
  optionalCall?(member: P, args: E[]): E;
  delete?(member: P): E;
}
export default function transform<
  P extends MemberPath,
  E extends Node,
  H extends Handlers<P, E>,
>(
  path: { traverse: Function },
  visitor: object,
  handlers: H & ThisType<H & Services<P>>,
): void;
