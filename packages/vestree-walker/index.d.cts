export type { Node } from "vestree-types";
import type { Node } from "vestree-types";
export interface WalkerContext<T extends { type: string } = Node> {
  skip(): void;
  remove(): void;
  replace(node: T): void;
}
export type SyncHandler<T extends { type: string } = Node> = (
  this: WalkerContext<T>,
  node: T,
  parent: T | null,
  key: string | undefined,
  index: number | null | undefined,
) => void;
export type AsyncHandler<T extends { type: string } = Node> = (
  this: WalkerContext<T>,
  node: T,
  parent: T | null,
  key: string | undefined,
  index: number | null | undefined,
) => Promise<void> | void;
export interface Visitors<H> {
  enter?: H;
  leave?: H;
}
export function walk(ast: Node, handlers: Visitors<SyncHandler>): Node | null;
export function walk<T extends { type: string }>(
  ast: T,
  handlers: Visitors<SyncHandler<T>>,
): T | null;
export function asyncWalk(
  ast: Node,
  handlers: Visitors<AsyncHandler>,
): Promise<Node | null>;
export function asyncWalk<T extends { type: string }>(
  ast: T,
  handlers: Visitors<AsyncHandler<T>>,
): Promise<T | null>;
