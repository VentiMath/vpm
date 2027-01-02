// CommonJS-compatible type entry for the imports made by Node 24 itself.
// Server consumers can compile without loading any browser library.
import type { Blob, File } from "node:buffer";
import type { ReadableStream } from "node:stream/web";
import type { MessagePort } from "node:worker_threads";

type Entries<V> = IterableIterator<[string, V]>;
interface Pairs<V> extends Iterable<[string, V]> {
  get(name: string): V | null;
  has(name: string): boolean;
  delete(name: string): void;
  keys(): IterableIterator<string>;
  values(): IterableIterator<V>;
  entries(): Entries<V>;
  [Symbol.iterator](): Entries<V>;
  forEach(callback: (value: V, key: string, list: this) => void, thisArg?: unknown): void;
}

export type HeadersInit =
  | Headers
  | Record<string, string | readonly string[]>
  | readonly (readonly [string, string])[];
export declare class Headers {
  constructor(init?: HeadersInit);
  append(name: string, value: string): void;
  set(name: string, value: string): void;
  getSetCookie(): string[];
}
export interface Headers extends Pairs<string> {}

type Part = string | File;
export declare class FormData {
  getAll(name: string): Part[];
  append(name: string, value: string | Blob): void;
  append(name: string, value: Blob, filename: string): void;
  set(name: string, value: string | Blob): void;
  set(name: string, value: Blob, filename: string): void;
}
export interface FormData extends Pairs<Part> {}

type Chunk = Uint8Array;
type Binary = ArrayBuffer | ArrayBufferView;
export type BodyInit =
  | string
  | Binary
  | URLSearchParams
  | FormData
  | Blob
  | ReadableStream<Chunk>
  | Iterable<Chunk>
  | AsyncIterable<Chunk>;
interface Body {
  readonly body: ReadableStream<Chunk> | null;
  readonly bodyUsed: boolean;
  bytes(): Promise<Uint8Array<ArrayBuffer>>;
  arrayBuffer(): Promise<ArrayBuffer>;
  blob(): Promise<Blob>;
  formData(): Promise<FormData>;
  json(): Promise<unknown>;
  text(): Promise<string>;
}

type Redirect = "follow" | "error" | "manual";
type Mode = "cors" | "no-cors" | "same-origin" | "navigate";
type Credentials = "include" | "omit" | "same-origin";
type Cache = "default" | "no-store" | "no-cache" | "reload" | "force-cache" | "only-if-cached";
type Referrer =
  | ""
  | "no-referrer"
  | "no-referrer-when-downgrade"
  | "same-origin"
  | "origin"
  | "strict-origin"
  | "origin-when-cross-origin"
  | "strict-origin-when-cross-origin"
  | "unsafe-url";

export interface RequestInit {
  method?: string;
  headers?: HeadersInit;
  body?: BodyInit | null;
  signal?: AbortSignal | null;
  duplex?: "half";
  credentials?: Credentials;
  cache?: Cache;
  mode?: Mode;
  redirect?: Redirect;
  referrer?: string;
  referrerPolicy?: Referrer;
  keepalive?: boolean;
  integrity?: string;
}
export interface Request extends Body {}
export declare class Request {
  constructor(input: string | URL | Request, init?: RequestInit);
  readonly url: string;
  readonly method: string;
  readonly headers: Headers;
  readonly signal: AbortSignal;
  readonly cache: Cache;
  readonly credentials: Credentials;
  readonly mode: Mode;
  readonly redirect: Redirect;
  readonly referrer: string;
  readonly referrerPolicy: Referrer;
  readonly keepalive: boolean;
  readonly integrity: string;
  readonly duplex: "half";
  clone(): Request;
}

export interface ResponseInit {
  status?: number;
  statusText?: string;
  headers?: HeadersInit;
}
export interface Response extends Body {}
export declare class Response {
  constructor(body?: BodyInit | null, init?: ResponseInit);
  static error(): Response;
  static redirect(url: string | URL, status?: number): Response;
  static json(value: unknown, init?: ResponseInit): Response;
  readonly headers: Headers;
  readonly ok: boolean;
  readonly redirected: boolean;
  readonly status: number;
  readonly statusText: string;
  readonly type: "basic" | "cors" | "default" | "error" | "opaque" | "opaqueredirect";
  readonly url: string;
  clone(): Response;
}

// Node imports these directly for node:http and worker_threads even in
// projects with the DOM library, where the browser owns the global names.
interface EventOptions {
  bubbles?: boolean;
  cancelable?: boolean;
  composed?: boolean;
}
export interface MessageEventInit<T = unknown> extends EventOptions {
  data?: T;
  lastEventId?: string;
  origin?: string;
  ports?: readonly MessagePort[];
}
export declare class MessageEvent<T = unknown> extends Event {
  constructor(type: string, init?: MessageEventInit<T>);
  readonly data: T;
  readonly origin: string;
  readonly lastEventId: string;
  readonly ports: readonly MessagePort[];
}
export interface CloseEventInit extends EventOptions {
  code?: number;
  reason?: string;
  wasClean?: boolean;
}
export declare class CloseEvent extends Event {
  constructor(type: string, init?: CloseEventInit);
  readonly code: number;
  readonly reason: string;
  readonly wasClean: boolean;
}

interface Channel {
  readonly url: string;
  readonly readyState: number;
  onopen: ((event: Event) => void) | null;
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
}
export interface EventSourceInit {
  withCredentials?: boolean;
}
export interface EventSource extends Channel {}
export declare class EventSource extends EventTarget {
  constructor(url: string | URL, init?: EventSourceInit);
  readonly withCredentials: boolean;
  static readonly CONNECTING: 0;
  static readonly OPEN: 1;
  static readonly CLOSED: 2;
  readonly CONNECTING: 0;
  readonly OPEN: 1;
  readonly CLOSED: 2;
  close(): void;
}
export interface WebSocketInit {
  protocols?: string | string[];
  headers?: HeadersInit;
}
export interface WebSocket extends Channel {}
export declare class WebSocket extends EventTarget {
  constructor(url: string | URL, protocols?: string | string[] | WebSocketInit);
  static readonly CONNECTING: 0;
  static readonly OPEN: 1;
  static readonly CLOSING: 2;
  static readonly CLOSED: 3;
  readonly CONNECTING: 0;
  readonly OPEN: 1;
  readonly CLOSING: 2;
  readonly CLOSED: 3;
  readonly protocol: string;
  readonly extensions: string;
  readonly bufferedAmount: number;
  binaryType: "arraybuffer" | "blob";
  onclose: ((event: CloseEvent) => void) | null;
  send(data: string | Blob | Binary): void;
  close(code?: number, reason?: string): void;
}
