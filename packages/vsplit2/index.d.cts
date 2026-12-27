declare namespace split {
  type Separator = string | RegExp;
  type Chunk = string | Uint8Array;
  type Callback = (error?: Error | null) => void;
  type Mapper<T> = (line: string) => T | undefined;
  interface Options {
    maxLength?: number;
    skipOverflow?: boolean;
    highWaterMark?: number;
    readableHighWaterMark?: number;
    writableHighWaterMark?: number;
  }
  interface LineStream<T> extends AsyncIterable<T> {
    readonly readable: boolean;
    readonly writable: boolean;
    readonly readableLength: number;
    readonly destroyed: boolean;
    write(input: Chunk, callback?: Callback): boolean;
    end(callback?: Callback): this;
    end(input: Chunk, callback?: Callback): this;
    on(event: "data", listener: (record: T) => void): this;
    on(event: "error", listener: (error: Error) => void): this;
    on(event: string | symbol, listener: (...args: any[]) => void): this;
    once(event: "data", listener: (record: T) => void): this;
    once(event: string | symbol, listener: (...args: any[]) => void): this;
    removeListener(
      event: string | symbol,
      listener: (...args: any[]) => void,
    ): this;
    emit(event: string | symbol, ...args: any[]): boolean;
    pipe<D extends { write(input: T): unknown }>(
      destination: D,
      options?: { end?: boolean },
    ): D;
    read(): T | null;
    pause(): this;
    resume(): this;
    destroy(error?: Error): this;
  }
}
declare function split(options?: split.Options): split.LineStream<string>;
declare function split(
  separator: split.Separator,
  options?: split.Options,
): split.LineStream<string>;
declare function split<T extends {}>(
  mapper: split.Mapper<T>,
  options?: split.Options,
): split.LineStream<T>;
declare function split<T extends {}>(
  separator: split.Separator,
  mapper: split.Mapper<T>,
  options?: split.Options,
): split.LineStream<T>;
export = split;
