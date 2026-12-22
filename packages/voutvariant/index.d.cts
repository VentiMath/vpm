export declare function format(template: string, ...args: unknown[]): string;
export declare class InvariantError extends Error {
  constructor(template: string, ...args: unknown[]);
}
export declare function invariant(
  condition: unknown,
  template: string,
  ...args: unknown[]
): asserts condition;
export declare namespace invariant {
  function as(
    type: new (message: string) => Error,
    condition: unknown,
    template: string,
    ...args: unknown[]
  ): asserts condition;
}
