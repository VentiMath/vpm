export interface TapOptions {
  name: string;
  stage?: number;
  before?: string | string[];
}
type Spec = string | TapOptions;
type Args<T> = T extends readonly unknown[] ? [...T] : [T];
type Names<T> = { [K in keyof T]: string };
type Done<R> = (error?: Error | null, result?: R) => void;
interface Base<T, R> {
  readonly name?: string;
  isUsed(): boolean;
  tap(spec: Spec, handler: (...args: Args<T>) => R): void;
}
interface Subscription<T, R> extends Base<T, R> {
  tapAsync(spec: Spec, handler: (...args: [...Args<T>, Done<R>]) => void): void;
  tapPromise(spec: Spec, handler: (...args: Args<T>) => PromiseLike<R>): void;
  withOptions(defaults: Partial<TapOptions>): Subscription<T, R>;
}
interface SyncSubscription<T> extends Base<T, void> {
  withOptions(defaults: Partial<TapOptions>): SyncSubscription<T>;
}
declare class Dispatch<T, R> {
  readonly name?: string;
  constructor(names?: Names<Args<T>>, name?: string);
  isUsed(): boolean;
  tap(spec: Spec, handler: (...args: Args<T>) => R): void;
  callAsync(...args: [...Args<T>, Done<R>]): void;
  promise(...args: Args<T>): Promise<R>;
}
export class SyncHook<T = []> extends Dispatch<T, void> {
  call(...args: Args<T>): void;
  withOptions(defaults: Partial<TapOptions>): SyncSubscription<T>;
}
declare class Series<T, R> extends Dispatch<T, R> {
  tapAsync(spec: Spec, handler: (...args: [...Args<T>, Done<R>]) => void): void;
  tapPromise(spec: Spec, handler: (...args: Args<T>) => PromiseLike<R>): void;
  withOptions(defaults: Partial<TapOptions>): Subscription<T, R>;
}
export class AsyncSeriesHook<T = []> extends Series<T, void> {}
export class AsyncSeriesBailHook<T = [], R = unknown> extends Series<
  T,
  R | undefined
> {}
