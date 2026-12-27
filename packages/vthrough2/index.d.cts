declare function through(options?: through.Options): through.Stream;
declare function through(
  fn: through.Handler,
  flush?: through.Flush,
): through.Stream;
declare function through(
  options: through.Options,
  fn: through.Handler,
  flush?: through.Flush,
): through.Stream;
declare namespace through {
  interface Options {
    highWaterMark?: number;
    writableHighWaterMark?: number;
    readableHighWaterMark?: number;
    objectMode?: boolean;
    writableObjectMode?: boolean;
    readableObjectMode?: boolean;
    decodeStrings?: boolean;
    autoDestroy?: boolean;
    [key: string]: unknown;
  }
  type Done = (error?: Error | null, value?: unknown) => void;
  interface Stream {
    options?: Options;
    readonly readableHighWaterMark: number;
    readonly writableHighWaterMark: number;
    readonly destroyed: boolean;
    write(value: unknown, callback?: (error?: Error | null) => void): boolean;
    end(value?: unknown): this;
    destroy(error?: Error): this;
    push(value: unknown): boolean;
    on(name: "error", listener: (error: Error) => void): this;
    on(name: string | symbol, listener: (...args: any[]) => void): this;
    once(name: string | symbol, listener: (...args: any[]) => void): this;
    pipe<T extends { write(value: any): unknown }>(
      target: T,
      options?: { end?: boolean },
    ): T;
    resume(): this;
    pause(): this;
    [Symbol.asyncIterator](): AsyncIterator<any>;
  }
  type Handler = (
    this: Stream,
    chunk: any,
    encoding: string,
    done: Done,
  ) => void;
  type Flush = (this: Stream, done: Done) => void;
  interface Factory {
    (options?: Options): Stream & { options: Options };
    new (options?: Options): Stream & { options: Options };
  }
  function transformer(options?: Options): Factory;
  function transformer(fn: Handler, flush?: Flush): Factory;
  function transformer(options: Options, fn: Handler, flush?: Flush): Factory;
  const transform: typeof through;
  const objectTransform: typeof through;
  const obj: typeof through;
  const ctor: typeof transformer;
}
export = through;
