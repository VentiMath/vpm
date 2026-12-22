type Callback<T> = (err: Error | null, value?: T) => void;
interface Operation<A extends unknown[], T> {
  (...args: A): Promise<T>;
  (...args: [...A, Callback<T>]): void;
}
export declare function fromCallback<A extends unknown[], T>(
  fn: (...args: [...A, Callback<T>]) => void,
): Operation<A, T>;
export declare function fromPromise<A extends unknown[], T>(
  fn: (...args: A) => Promise<T>,
): Operation<A, T>;
