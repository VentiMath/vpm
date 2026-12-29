export type Next = (error?: unknown, keepGoing?: boolean) => void;
export type Done = (error: unknown) => void;
type Step<T> = (value: T, next: Next) => void;
type KeyStep<T, K> = (value: T, key: K, next: Next) => void;
export function each<T>(
  items: Iterable<T>,
  visit: Step<T>,
  finish?: Done,
): void;
export function each<T>(
  items: Iterable<T>,
  visit: KeyStep<T, number>,
  finish?: Done,
): void;
export function each<T>(
  items: Readonly<Record<string, T>>,
  visit: Step<T>,
  finish?: Done,
): void;
export function each<T>(
  items: Readonly<Record<string, T>>,
  visit: KeyStep<T, string>,
  finish?: Done,
): void;
export { each as forEach };
