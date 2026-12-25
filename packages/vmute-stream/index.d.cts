declare namespace MuteStream {
  interface Options {
    replace?: string;
    prompt?: string;
  }
  type Chunk = string | Uint8Array;
  interface Destination {
    write(chunk: Chunk): unknown;
    on(event: string, listener: (...args: any[]) => void): unknown;
  }
}
declare class MuteStream {
  constructor(options?: MuteStream.Options);
  muted: boolean;
  replace?: string;
  readonly readable: boolean;
  readonly writable: boolean;
  isTTY: boolean;
  readonly columns: number | undefined;
  readonly rows: number | undefined;
  on(event: "data", listener: (chunk: MuteStream.Chunk) => void): this;
  on(event: string | symbol, listener: (...args: any[]) => void): this;
  once(event: string | symbol, listener: (...args: any[]) => void): this;
  removeListener(
    event: string | symbol,
    listener: (...args: any[]) => void,
  ): this;
  emit(event: string | symbol, ...args: any[]): boolean;
  pipe<T extends MuteStream.Destination>(
    destination: T,
    options?: { end?: boolean },
  ): T;
  pause(): unknown;
  resume(): unknown;
  mute(): void;
  unmute(): void;
  write(chunk: MuteStream.Chunk): true | undefined;
  end(last?: MuteStream.Chunk): void;
  destroy(error?: Error): void;
  destroySoon(): void;
  close(): void;
}
export = MuteStream;
