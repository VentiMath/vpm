type Result<T> = T | PromiseLike<T>;
type Visitor<T, R> = (
  item: T,
  index: number,
  source: readonly T[],
) => Result<R>;
type Combiner<T, R> = (
  accumulator: R,
  item: T,
  index: number,
  source: readonly T[],
) => Result<R>;
export function conform(): never[];
export function conform<T>(input: T | T[] | undefined): T[];
export function map<T, R>(
  values: readonly T[],
  visit: Visitor<T, R>,
): Promise<R[]>;
export function filter<T>(values: T[], keep: Visitor<T, boolean>): Promise<T[]>;
export function filter<T>(
  values: readonly T[],
  keep: Visitor<T, boolean>,
): Promise<readonly T[]>;
export function concurrentFilter<T>(
  values: readonly T[],
  keep: (value: T) => Result<boolean>,
): Promise<T[]>;
export function reduce<T>(
  values: readonly T[],
  combine: Combiner<T, T>,
): Promise<T>;
export function reduce<T, R>(
  values: readonly T[],
  combine: Combiner<T, R>,
  initial: R,
): Promise<R>;
export function splice<T>(
  values: readonly T[],
  start: number,
  count?: number,
  ...items: T[]
): T[];
export function move<T>(values: readonly T[], from: number, to: number): T[];
export function replace<T>(values: readonly T[], index: number, value: T): T[];
declare const api: {
  conform: typeof conform;
  map: typeof map;
  filter: typeof filter;
  concurrentFilter: typeof concurrentFilter;
  reduce: typeof reduce;
  splice: typeof splice;
  move: typeof move;
  replace: typeof replace;
};
export default api;
