export interface WritableStreamBufferOptions {
  allocSize?: number;
  growSize?: number;
  highWaterMark?: number;
  decodeStrings?: boolean;
  defaultEncoding?: string;
  autoDestroy?: boolean;
  emitClose?: boolean;
  objectMode?: false;
}
export interface CapturedBytes extends Uint8Array {
  toString(encoding?: string, start?: number, end?: number): string;
}
type Done = (error?: Error | null) => void;
type Listener = (...args: any[]) => void;
type EventName = string | symbol;
export class WritableStreamBuffer {
  constructor(options?: WritableStreamBufferOptions);
  readonly size: number;
  readonly destroyed: boolean;
  readonly writable: boolean;
  readonly writableEnded: boolean;
  readonly writableFinished: boolean;
  readonly writableLength: number;
  readonly writableHighWaterMark: number;
  readonly writableNeedDrain: boolean;
  consume(bytes?: number): CapturedBytes;
  write(data: string | Uint8Array, cb?: Done): boolean;
  write(data: string | Uint8Array, encoding: string, cb?: Done): boolean;
  end(cb?: () => void): this;
  end(data: string | Uint8Array, cb?: () => void): this;
  end(data: string | Uint8Array, encoding: string, cb?: () => void): this;
  cork(): void;
  uncork(): void;
  destroy(error?: Error): this;
  on(event: EventName, listener: Listener): this;
  once(event: EventName, listener: Listener): this;
  addListener(event: EventName, listener: Listener): this;
  removeListener(event: EventName, listener: Listener): this;
  off(event: EventName, listener: Listener): this;
  prependListener(event: EventName, listener: Listener): this;
  prependOnceListener(event: EventName, listener: Listener): this;
  removeAllListeners(event?: EventName): this;
  setMaxListeners(n: number): this;
  getMaxListeners(): number;
  listeners(event: EventName): Listener[];
  rawListeners(event: EventName): Listener[];
  emit(event: EventName, ...args: any[]): boolean;
  listenerCount(event: EventName, listener?: Listener): number;
  eventNames(): EventName[];
}
declare const api: { WritableStreamBuffer: typeof WritableStreamBuffer };
export default api;
