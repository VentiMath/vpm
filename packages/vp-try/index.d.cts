interface Invoke {
  <A extends unknown[], T>(
    fn: (...args: A) => T,
    ...args: A
  ): Promise<Awaited<T>>;
  readonly default: Invoke;
}
declare const invoke: Invoke;
export = invoke;
