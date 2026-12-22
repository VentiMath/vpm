export declare class DeferredPromise<
  T = unknown,
  E = unknown,
> extends Promise<T> {
  constructor(
    start?: (
      resolve: (value: T | PromiseLike<T>) => void,
      reject: (reason?: E) => void,
    ) => void,
  );
  readonly state: "pending" | "fulfilled" | "rejected";
  readonly rejectionReason: E | undefined;
  readonly resolve: (value: T | PromiseLike<T>) => void;
  readonly reject: (reason?: E) => void;
}
