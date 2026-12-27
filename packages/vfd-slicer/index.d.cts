export interface RangeOptions {
  start?: number;
  end?: number;
  highWaterMark?: number;
  encoding?: string;
}
export interface RangeStream<T = Uint8Array> extends AsyncIterable<T> {
  readonly destroyed: boolean;
  on(event: "data", fn: (chunk: T) => void): this;
  on(event: string, fn: (...args: any[]) => void): this;
  once(event: string, fn: (...args: any[]) => void): this;
  pipe<D extends { write(data: T): unknown }>(
    dest: D,
    options?: { end?: boolean },
  ): D;
  destroy(error?: Error): this;
  resume(): this;
  pause(): this;
}
declare class Source {
  readonly refCount: number;
  ref(): void;
  unref(): void;
  read<T extends Uint8Array>(
    target: T,
    offset: number,
    length: number,
    position: number,
    callback: (error: Error | null, count: number, buffer: T) => void,
  ): void;
  createReadStream(
    options: RangeOptions & { encoding: string },
  ): RangeStream<string>;
  createReadStream(
    options?: RangeOptions & { encoding?: undefined },
  ): RangeStream;
  createReadStream(options: RangeOptions): RangeStream<string | Uint8Array>;
  on(event: string, fn: (...args: any[]) => void): this;
  once(event: string, fn: (...args: any[]) => void): this;
}
export interface FileOptions {
  autoClose?: boolean;
}
export interface BufferOptions {
  maxChunkSize?: number;
}
export class FdSlicer extends Source {
  constructor(fd: number, options?: FileOptions);
  readonly fd: number;
  readonly autoClose: boolean;
}
export class BufferSlicer extends Source {
  constructor(buffer: ArrayBufferView, options?: BufferOptions);
  readonly buffer: Uint8Array;
  readonly maxChunkSize: number;
}
export function createFromFd(fd: number, options?: FileOptions): FdSlicer;
export function createFromBuffer(
  buffer: ArrayBufferView,
  options?: BufferOptions,
): BufferSlicer;
