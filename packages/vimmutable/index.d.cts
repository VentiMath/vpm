export interface ValueObject {
  equals(other: unknown): boolean;
  hashCode(): number;
}
interface Collection<K, V> extends ValueObject {
  readonly size: number;
  isEmpty(): boolean;
  has(key: K): boolean;
  get(key: K): V | undefined;
  get<F>(key: K, fallback: F): V | F;
  keys(): IterableIterator<K>;
  values(): IterableIterator<V>;
  entries(): IterableIterator<[K, V]>;
  delete(key: K): this;
  set(key: K, value: V): this;
  forEach(
    fn: (value: V, key: K, collection: this) => unknown,
    context?: unknown,
  ): number;
  reduce<R>(
    fn: (result: R, value: V, key: K, collection: this) => R,
    seed: R,
  ): R;
  reduce(
    fn: (result: V, value: V, key: K, collection: this) => V,
  ): V | undefined;
}
export interface List<T> extends Collection<number, T>, Iterable<T> {
  first(): T | undefined;
  first<F>(fallback: F): T | F;
  last(): T | undefined;
  last<F>(fallback: F): T | F;
  push(...values: T[]): List<T>;
  sort(compare?: (a: T, b: T) => number): List<T>;
  map<R>(
    fn: (value: T, key: number, collection: this) => R,
    ctx?: unknown,
  ): List<R>;
  findIndex(
    fn: (value: T, key: number, collection: this) => unknown,
    ctx?: unknown,
  ): number;
  join(separator?: string): string;
  toArray(): T[];
}
export interface OrderedMap<K, V> extends Collection<K, V>, Iterable<[K, V]> {
  entrySeq(): List<[K, V]>;
  toArray(): [K, V][];
}
export function List<T = unknown>(
  values?: Iterable<T> | ArrayLike<T> | null,
): List<T>;
export namespace List {
  function isList(value: unknown): value is List<unknown>;
}
export function OrderedMap<K = unknown, V = unknown>(
  pairs?: Iterable<readonly [K, V]> | null,
): OrderedMap<K, V>;
export function OrderedMap<V>(values: Record<string, V>): OrderedMap<string, V>;
export namespace OrderedMap {
  function isOrderedMap(value: unknown): value is OrderedMap<unknown, unknown>;
}
export const isList: typeof List.isList;
export const isOrderedMap: typeof OrderedMap.isOrderedMap;
export function is(a: unknown, b: unknown): boolean;
export function hash(value: unknown): number;
