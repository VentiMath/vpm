export type Attributes = Record<string, string | number | boolean | string[] | boolean[] | number[] | undefined>;
export interface Context {
  getValue(key: symbol): unknown;
  setValue(key: symbol, value: unknown): Context;
  deleteValue(key: symbol): Context;
}
export declare const ROOT_CONTEXT: Context;
export declare function createContextKey(name: string): symbol;
export interface ContextManager {
  active(): Context;
  with<A extends unknown[], R>(ctx: Context, fn: (...args: A) => R, receiver?: unknown, ...args: A): R;
  bind<T>(ctx: Context, target: T): T;
  disable(): void;
}
export declare const context: ContextManager & {setGlobalContextManager(manager: ContextManager): boolean};
export declare enum SpanKind { INTERNAL, SERVER, CLIENT, PRODUCER, CONSUMER }
export declare enum SpanStatusCode { UNSET, OK, ERROR }
export declare enum TraceFlags { NONE, SAMPLED }
export interface SpanContext {
  traceId: string;
  spanId: string;
  traceFlags: number;
  isRemote?: boolean;
}
export interface Span {
  spanContext(): SpanContext;
  isRecording(): boolean;
  end(time?: number): void;
  recordException(error: Error | string): void;
  addEvent(name: string, attrs?: Attributes): this;
  addLink(link: {context: SpanContext}): this;
  addLinks(links: {context: SpanContext}[]): this;
  updateName(name: string): this;
  setAttribute(name: string, value: NonNullable<Attributes[string]>): this;
  setAttributes(attrs: Attributes): this;
  setStatus(status: {code: SpanStatusCode, message?: string}): this;
}
export interface SpanOptions {root?: boolean; attributes?: Attributes; kind?: SpanKind}
export interface Tracer {
  startSpan(name: string, options?: SpanOptions, parent?: Context): Span;
  startActiveSpan<R>(name: string, fn: (span: Span) => R): R;
  startActiveSpan<R>(name: string, options: SpanOptions, fn: (span: Span) => R): R;
  startActiveSpan<R>(name: string, options: SpanOptions, ctx: Context, fn: (span: Span) => R): R;
}
export interface TracerProvider {
  getTracer(name: string, version?: string, options?: {schemaUrl?: string}): Tracer;
}
export declare const trace: TracerProvider & {
  getTracerProvider(): TracerProvider;
  setGlobalTracerProvider(provider: TracerProvider): boolean;
  disable(): void;
  getActiveSpan(): Span | undefined;
  getSpan(ctx: Context): Span | undefined;
  setSpan(ctx: Context, span: Span): Context;
  getSpanContext(ctx: Context): SpanContext | undefined;
  setSpanContext(ctx: Context, sc: SpanContext): Context;
  deleteSpan(ctx: Context): Context;
  wrapSpanContext(sc: SpanContext): Span;
};
export declare const INVALID_TRACEID: string, INVALID_SPANID: string, INVALID_SPAN_CONTEXT: Readonly<SpanContext>;
export declare function isValidTraceId(value: string): boolean;
export declare function isValidSpanId(value: string): boolean;
export declare function isSpanContextValid(value: SpanContext): boolean;
