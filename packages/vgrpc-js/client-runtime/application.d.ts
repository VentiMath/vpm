// GAX loads the schema and passes the definitions to the client. Describing
// that structural boundary here avoids a second installation of the loader.
type ByteBuffer = typeof globalThis extends { Buffer: { alloc(size: number): infer B } }
  ? B : Uint8Array<ArrayBuffer>;
interface ProtobufTypeDefinition {
  format: string;
  type: object;
  fileDescriptorProtos: ByteBuffer[];
}
type PackageDefinition = Record<string, ServiceDefinition | ProtobufTypeDefinition>;


export type MetadataValue = string | ByteBuffer;
export interface MetadataOptions {
  idempotentRequest?: boolean;
  waitForReady?: boolean;
  cacheableRequest?: boolean;
  corked?: boolean;
}
export class Metadata {
  constructor(options?: MetadataOptions);
  static fromHttp2Headers(headers: Record<string, string | string[] | number | undefined>): Metadata;
  set(key: string, value: MetadataValue): void;
  add(key: string, value: MetadataValue): void;
  remove(key: string): void;
  get(key: string): MetadataValue[];
  getMap(): Record<string, MetadataValue>;
  clone(): Metadata;
  merge(other: Metadata): void;
  toHttp2Headers(): Record<string, string | string[]>;
  setOptions(options: MetadataOptions): void;
  getOptions(): MetadataOptions;
  setOpaque(key: string, value: unknown): void;
  getOpaque(key: string): unknown;
}

export enum status {
  OK, CANCELLED, UNKNOWN, INVALID_ARGUMENT, DEADLINE_EXCEEDED, NOT_FOUND,
  ALREADY_EXISTS, PERMISSION_DENIED, RESOURCE_EXHAUSTED, FAILED_PRECONDITION,
  ABORTED, OUT_OF_RANGE, UNIMPLEMENTED, INTERNAL, UNAVAILABLE, DATA_LOSS, UNAUTHENTICATED
}
export enum connectivityState { IDLE, CONNECTING, READY, TRANSIENT_FAILURE, SHUTDOWN }
export enum compressionAlgorithms { identity, deflate, gzip }
export enum logVerbosity { DEBUG, INFO, ERROR, NONE }
export enum propagate {
  DEADLINE = 1, CENSUS_STATS_CONTEXT = 2, CENSUS_TRACING_CONTEXT = 4,
  CANCELLATION = 8, DEFAULTS = 65535
}
export interface StatusObject { code: status; details: string; metadata: Metadata }
export type ServiceError = Error & StatusObject;
export class StatusBuilder {
  withCode(code: status): this;
  withDetails(details: string): this;
  withMetadata(metadata: Metadata): this;
  build(): Partial<StatusObject>;
}
type GeneratorInput = { service_url: string };
type Generator = (input: GeneratorInput, done: (error: Error | null, data?: Metadata) => void) => void;
export abstract class CallCredentials {
  static createEmpty(): CallCredentials;
  static createFromMetadataGenerator(generate: Generator): CallCredentials;
  static createFromGoogleCredential(auth: { getRequestHeaders(url?: string): Promise<unknown> }): CallCredentials;
  compose(other: CallCredentials): CallCredentials;
  generateMetadata(input: GeneratorInput): Promise<Metadata>;
}
export class ChannelCredentials {
  private constructor();
  static createInsecure(): ChannelCredentials;
  static createSsl(ca?: ByteBuffer | null, key?: ByteBuffer | null, cert?: ByteBuffer | null, verifyOptions?: object): ChannelCredentials;
  static createFromSecureContext(context: object, verifyOptions?: object): ChannelCredentials;
  compose(other: CallCredentials): ChannelCredentials;
}
export const credentials: Pick<typeof CallCredentials,'createEmpty'|'createFromGoogleCredential'|'createFromMetadataGenerator'> &
  Pick<typeof ChannelCredentials,'createInsecure'|'createSsl'|'createFromSecureContext'> & {
    combineCallCredentials(first: CallCredentials, ...more: CallCredentials[]): CallCredentials;
    combineChannelCredentials(first: ChannelCredentials, ...more: CallCredentials[]): ChannelCredentials;
  };

export type ChannelOptions = Partial<Record<
  'grpc.ssl_target_name_override' | 'grpc.primary_user_agent' | 'grpc.secondary_user_agent' |
  'grpc.default_authority' | 'grpc.service_config', string>> & Partial<Record<
  'grpc.keepalive_time_ms' | 'grpc.keepalive_timeout_ms' | 'grpc.keepalive_permit_without_calls' |
  'grpc.initial_reconnect_backoff_ms' | 'grpc.max_reconnect_backoff_ms' |
  'grpc.max_send_message_length' | 'grpc.max_receive_message_length' |
  'grpc.default_compression_algorithm' | 'grpc.enable_retries' |
  'grpc.per_rpc_retry_buffer_size' | 'grpc.retry_buffer_size' |
  'grpc-node.max_session_memory' | 'grpc-node.flow_control_window', number>> & {
    'grpc.use_local_subchannel_pool'?: 1;
    'grpc.lb_policy_name'?: 'pick_first';
  };
export type ClientOptions = ChannelOptions;
export interface CallOptions { deadline?: number | Date; host?: string; credentials?: CallCredentials }
type Ready = (error?: Error) => void;
export class Channel {
  constructor(target: string, credentials: ChannelCredentials, options?: ClientOptions);
  getTarget(): string;
  getConnectivityState(connect: boolean): connectivityState;
  watchConnectivityState(state: connectivityState, deadline: number | Date, done: Ready): void;
  close(): void;
}
export type ChannelInterface = Channel;
export interface ClientUnaryCall {
  cancel(): void;
  getPeer(): string;
  on(event: 'metadata', listener: (value: Metadata) => void): this;
  on(event: 'status', listener: (value: StatusObject) => void): this;
  on(event: 'error', listener: (error: ServiceError) => void): this;
}
export type ClientReadableStream<T> = ClientUnaryCall & AsyncIterable<T> & {
  on(event: 'data', listener: (item: T) => void): ClientReadableStream<T>;
  on(event: 'end', listener: () => void): ClientReadableStream<T>;
  pause(): ClientReadableStream<T>;
  resume(): ClientReadableStream<T>;
};
export type ClientWritableStream<T> = ClientUnaryCall & { write(item: T): boolean; end(): void };
export type ClientDuplexStream<I,O> = ClientWritableStream<I> & ClientReadableStream<O>;
export type requestCallback<T> = (error: ServiceError | null, response?: T) => void;
type Args = [] | [Metadata] | [CallOptions] | [Metadata, CallOptions];
type Encode<T> = (input: T) => ByteBuffer;
type Decode<T> = (bytes: ByteBuffer) => T;
export class Client {
  constructor(address: string, credentials: ChannelCredentials, options?: ClientOptions);
  close(): void;
  getChannel(): Channel;
  waitForReady(deadline: Date | number, done: Ready): void;
  makeUnaryRequest<I,O>(path: string, encode: Encode<I>, decode: Decode<O>, data: I, ...args: [...Args, requestCallback<O>]): ClientUnaryCall;
  makeClientStreamRequest<I,O>(path: string, encode: Encode<I>, decode: Decode<O>, ...args: [...Args, requestCallback<O>]): ClientWritableStream<I>;
  makeServerStreamRequest<I,O>(path: string, encode: Encode<I>, decode: Decode<O>, data: I, ...args: Args): ClientReadableStream<O>;
  makeBidiStreamRequest<I,O>(path: string, encode: Encode<I>, decode: Decode<O>, ...args: Args): ClientDuplexStream<I,O>;
}
export type ServiceDefinition = Record<string, {
  path: string; requestStream: boolean; responseStream: boolean; originalName?: string;
  requestSerialize: Encode<any>; requestDeserialize: Decode<any>;
  responseSerialize: Encode<any>; responseDeserialize: Decode<any>;
}>;
export interface ServiceClientConstructor {
  new(address: string, credentials: ChannelCredentials, options?: ChannelOptions): Client & Record<string, Function>;
  service: ServiceDefinition;
  serviceName: string;
}
export interface GrpcObject { [name: string]: GrpcObject | ServiceClientConstructor | ProtobufTypeDefinition }
export function loadPackageDefinition(definition: PackageDefinition): GrpcObject;
export function makeClientConstructor(service: ServiceDefinition, name: string, options?: object): ServiceClientConstructor;
export { makeClientConstructor as makeGenericClientConstructor };
export function closeClient(client: Client): void;
export function getClientChannel(client: Client): Channel;
export function waitForClientReady(client: Client, deadline: Date | number, done: Ready): void;
export function load(...args: unknown[]): never;
export function loadObject(...args: unknown[]): never;
