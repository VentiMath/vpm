declare class WebSocket {
  constructor(
    url: string | { href: string },
    protocols?: string | readonly string[] | WebSocket.Options,
    options?: WebSocket.Options,
  );
  static readonly CONNECTING: 0;
  static readonly OPEN: 1;
  static readonly CLOSING: 2;
  static readonly CLOSED: 3;
  readonly CONNECTING: 0;
  readonly OPEN: 1;
  readonly CLOSING: 2;
  readonly CLOSED: 3;
  readonly readyState: 0 | 1 | 2 | 3;
  readonly url: string;
  readonly protocol: string;
  readonly extensions: string;
  readonly bufferedAmount: number;
  binaryType: "nodebuffer" | "arraybuffer";
  send(data: WebSocket.Data, callback?: WebSocket.Callback): void;
  send(
    data: WebSocket.Data,
    options: { binary?: boolean; fin?: true; mask?: true },
    callback?: WebSocket.Callback,
  ): void;
  ping(data?: WebSocket.Data, callback?: WebSocket.Callback): void;
  pong(data?: WebSocket.Data, callback?: WebSocket.Callback): void;
  close(code?: number, reason?: string | Uint8Array): void;
  terminate(): void;
  on<K extends keyof WebSocket.Events>(
    event: K,
    callback: WebSocket.Events[K],
  ): this;
  once<K extends keyof WebSocket.Events>(
    event: K,
    callback: WebSocket.Events[K],
  ): this;
  off<K extends keyof WebSocket.Events>(
    event: K,
    callback: WebSocket.Events[K],
  ): this;
  removeListener<K extends keyof WebSocket.Events>(
    event: K,
    callback: WebSocket.Events[K],
  ): this;
}
declare namespace WebSocket {
  type Data = string | ArrayBuffer | ArrayBufferView;
  type Callback = (error?: Error | null) => void;
  interface Options {
    headers?: Record<string, string>;
    origin?: string;
    rejectUnauthorized?: boolean;
    ca?: string | Uint8Array;
    handshakeTimeout?: number;
    maxPayload?: number;
  }
  interface Events {
    open: () => void;
    upgrade: (response: {
      statusCode: number;
      headers: Record<string, string | string[] | undefined>;
    }) => void;
    close: (code: number, reason: Uint8Array) => void;
    error: (error: Error) => void;
    message: (data: Uint8Array | ArrayBuffer, binary: boolean) => void;
    ping: (data: Uint8Array) => void;
    pong: (data: Uint8Array) => void;
  }
}
export = WebSocket;
