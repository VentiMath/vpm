export type Result<Data, Failure = unknown> =
  | { data: Data; error: null }
  | { data: null; error: Failure };
export declare function until<T, E = unknown>(
  operation: () => T | PromiseLike<T>,
): Promise<Result<Awaited<T>, E>>;
