import type { Request as HttpRequest, Response } from 'vexpress';
import type { ByteBuffer } from 'vbody-parser';
export type { Response };

export interface CancellationController {
  readonly signal: CancellationSignal;
  abort(reason?: any): void;
}
export interface CancellationSignal {
  readonly reason: any;
  readonly aborted: boolean;
  throwIfAborted(): void;
  removeEventListener(event: 'abort', callback: () => void): void;
  addEventListener(event: 'abort', callback: () => void, options?: boolean | { once?: boolean }): void;
}

/** The verified bytes precede text decoding and JSON parsing. */
export interface Request extends HttpRequest {
  executionId?: string;
  spanId?: string;
  rawBody?: ByteBuffer;
  abortController?: CancellationController;
}

export interface CloudEvent<T = unknown> {
  [key: string]: unknown;
  specversion: string;
  type: string;
  id: string;
  source: string;
  time?: string;
  subject?: string;
  datacontenttype?: string;
  dataschema?: string;
  data_base64?: string;
  data?: T;
}
export interface CloudFunctionsContext {
  resource?: string | Record<string, string>;
  eventType?: string;
  timestamp?: string;
  eventId?: string;
}
export interface LegacyEvent { context: CloudFunctionsContext; data: Record<string, any> }
export interface Data { data: object }
export type LegacyCloudFunctionsContext = Data | CloudFunctionsContext;
export type Context = CloudEvent | CloudFunctionsContext;

export type DoneCallback = (failure?: unknown, result?: unknown) => void;
export type HttpFunction = (request: Request, response: Response) => any;
export type CloudEventFunction<T = unknown> = (event: CloudEvent<T>) => any;
export type CloudEventFunctionWithCallback<T = unknown> = (event: CloudEvent<T>, done: DoneCallback) => any;
export type EventFunction = (payload: {}, context: Context) => any;
export type EventFunctionWithCallback = (payload: {}, context: Context, done: DoneCallback) => any;
export type HandlerFunction<T = unknown> = HttpFunction | CloudEventFunction<T> |
  CloudEventFunctionWithCallback<T> | EventFunction | EventFunctionWithCallback;

export interface InvocationRequest {
  header(field: string): string | undefined;
  body(): ByteBuffer | string;
}
export interface InvocationResponse {
  setHeader(field: string, value: string): void;
  write(chunk: ByteBuffer | string): void;
  end(chunk: ByteBuffer | string): void;
}

export function http(name: string, fn: HttpFunction): void;
export function cloudEvent<T = unknown>(name: string, fn: CloudEventFunction<T>): void;
export function cloudEvent<T = unknown>(name: string, fn: CloudEventFunctionWithCallback<T>): void;
