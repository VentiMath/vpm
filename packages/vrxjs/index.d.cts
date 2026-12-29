export interface Unsubscribable {
  unsubscribe(): void;
}
export type TeardownLogic = Unsubscribable | (() => void) | void;
export interface Observer<T> {
  next(value: T): void;
  error(error: unknown): void;
  complete(): void;
}
export type ObservableInput<T> =
  Observable<T> | PromiseLike<T> | Iterable<T> | ArrayLike<T>;
export type OperatorFunction<T, R> = (source: Observable<T>) => Observable<R>;
export type MonoTypeOperatorFunction<T> = OperatorFunction<T, T>;
export class UnsubscriptionError extends Error {
  readonly errors: unknown[];
  constructor(errors: unknown[]);
}
export class Subscription implements Unsubscribable {
  constructor(teardown?: () => void);
  readonly closed: boolean;
  unsubscribe(): void;
  add(teardown: TeardownLogic): void;
  remove(teardown: TeardownLogic): void;
}
interface Sink<T> extends Subscription, Observer<T> {}
export class Observable<T> {
  constructor(subscribe?: (observer: Sink<T>) => TeardownLogic);
  subscribe(observer?: Partial<Observer<T>> | null): Subscription;
  subscribe(
    next?: ((value: T) => void) | null,
    error?: (error: unknown) => void,
    complete?: () => void,
  ): Subscription;
  pipe(): Observable<T>;
  pipe<A>(a: OperatorFunction<T, A>): Observable<A>;
  pipe<A, B>(
    a: OperatorFunction<T, A>,
    b: OperatorFunction<A, B>,
  ): Observable<B>;
  pipe<A, B, C>(
    a: OperatorFunction<T, A>,
    b: OperatorFunction<A, B>,
    c: OperatorFunction<B, C>,
  ): Observable<C>;
  pipe<A, B, C, D>(
    a: OperatorFunction<T, A>,
    b: OperatorFunction<A, B>,
    c: OperatorFunction<B, C>,
    d: OperatorFunction<C, D>,
  ): Observable<D>;
}
export class Subject<T>
  extends Observable<T>
  implements Observer<T>, Unsubscribable
{
  constructor();
  readonly observed: boolean;
  readonly closed: boolean;
  readonly isStopped: boolean;
  asObservable(): Observable<T>;
  next(value: T): void;
  complete(): void;
  error(error: unknown): void;
  unsubscribe(): void;
}
export function from<T>(input: ObservableInput<T>): Observable<T>;
export function of<T>(...items: T[]): Observable<T>;
export function map<T, R>(
  project: (value: T, index: number) => R,
): OperatorFunction<T, R>;
export function filter<T, S extends T>(
  fn: (value: T, index: number) => value is S,
): OperatorFunction<T, S>;
export function filter<T>(
  fn: (value: T, index: number) => boolean,
): MonoTypeOperatorFunction<T>;
export function mergeMap<T, R>(
  project: (value: T, index: number) => ObservableInput<R>,
  concurrent?: number,
): OperatorFunction<T, R>;
export function takeUntil<T>(
  notifier: ObservableInput<unknown>,
): MonoTypeOperatorFunction<T>;
export function pipe<T, A>(a: (v: T) => A): (s: T) => A;
export function pipe<T, A, B>(a: (v: T) => A, b: (v: A) => B): (s: T) => B;
export function pipe<T, A, B, C>(
  a: (v: T) => A,
  b: (v: A) => B,
  c: (v: B) => C,
): (s: T) => C;
