declare function helpers(count: number): {
  times(): number[];
  times<T>(fn: (index: number) => T): T[];
};
declare namespace helpers {
  function times(count: number): number[];
  function times<T>(count: number, fn: (index: number) => T): T[];
  type List<T> = readonly T[] | Readonly<Record<string, T>> | null | undefined;
  type Callback<T, R> = (value: T, key: number | string, source: NonNullable<List<T>>) => R;
  type Predicate<T> = Callback<T, unknown> | Partial<T> | keyof T;
  type Field<T> = keyof T | ((value: T) => unknown);
  type Path = string | number | symbol | readonly PropertyKey[];
  type Combined<T extends readonly unknown[]> =
    T extends readonly [infer A, ...infer Rest] ? NonNullable<A> & Combined<Rest> : unknown;
  function clone<T>(value: T): T;
  function cloneDeep<T>(value: T): T;
  function defaults<T, U extends unknown[]>(value: T, ...sources: U): NonNullable<T> & Combined<U>;
  function merge<T, U extends unknown[]>(value: T, ...sources: U): NonNullable<T> & Combined<U>;
  function isObject(value: unknown): value is object;
  function isEmpty(value: unknown): boolean;
  function isEqual(left: unknown, right: unknown): boolean;
  function set<T>(object: T, path: Path, value: unknown): T;
  function setWith<T>(object: T, path: Path, value: unknown,
    customizer?: (current: unknown, key: PropertyKey, parent: object) => unknown): T;
  function countBy<T>(list: List<T>, field?: Field<T>): Record<PropertyKey, number>;
  function find<T>(list: List<T>, predicate?: Predicate<T>): T | undefined;
  function filter<T>(list: List<T>, predicate?: Predicate<T>): T[];
  function reject<T>(list: List<T>, predicate?: Predicate<T>): T[];
  function some<T>(list: List<T>, predicate?: Predicate<T>): boolean;
  function map<T, R>(list: List<T>, fn: Callback<T, R>): R[];
  function map<T, K extends keyof T>(list: List<T>, key: K): T[K][];
  function transform<T, A>(list: Record<string, T>, fn: (acc: A, value: T, key: string, source: Record<string, T>) => unknown, initial: A): A;
  function transform<T, A>(list: readonly T[], fn: (acc: A, value: T, index: number, source: readonly T[]) => unknown, initial: A): A;
  function orderBy<T>(list: List<T>, criteria?: Field<T> | readonly Field<T>[], directions?: 'asc' | 'desc' | readonly ('asc' | 'desc')[]): T[];
  function sortBy<T>(list: List<T>, ...criteria: (Field<T> | readonly Field<T>[])[]): T[];
  function xor<T>(...lists: (readonly T[] | null | undefined)[]): T[];
  function deburr(input?: string): string;
  function truncate(input: string, options?: { length?: number; omission?: string }): string;
  function uniqueId(prefix?: string): string;
  interface Debounced<A extends unknown[], R> {
    (...args: A): R | undefined;
    cancel(): void;
    flush(): R | undefined;
  }
  function debounce<A extends unknown[], R>(fn: (...args: A) => R, wait?: number,
    options?: { leading?: boolean; trailing?: boolean; maxWait?: number }): Debounced<A, R>;
}
export = helpers;
