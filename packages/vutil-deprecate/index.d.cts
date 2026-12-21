declare function deprecate<This, Args extends unknown[], Result>(
  target: (this: This, ...args: Args) => Result,
  message: string,
): (this: This, ...args: Args) => Result;
declare function deprecate<Args extends unknown[], Instance>(
  target: new (...args: Args) => Instance,
  message: string,
): new (...args: Args) => Instance;
export = deprecate;
