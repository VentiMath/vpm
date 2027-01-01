import type { IConversionOptions, INamespace, IParseOptions } from 'vprotobufjs';
import type { FileDescriptorSet } from 'vprotobufjs/ext/descriptor';
import Long = require('vlong');
export { Long };

export type Options = IConversionOptions & IParseOptions & { includeDirs?: string[] };
export interface Bytes extends Uint8Array<ArrayBuffer> {
  toString(encoding?: string, start?: number, end?: number): string;
}
export type ByteBuffer = typeof globalThis extends { Buffer: { alloc(size: number): infer B } } ? B : Bytes;
export interface AnyExtension { '@type': string }
export function isAnyExtension(value: unknown): value is AnyExtension;
export type Serialize<Input> = (value: Input) => ByteBuffer;
export type Deserialize<Output> = (data: Uint8Array) => Output;
export interface ProtobufTypeDefinition {
  type: object;
  fileDescriptorProtos: ByteBuffer[];
  format: string;
}
export interface EnumTypeDefinition extends ProtobufTypeDefinition {
  format: 'Protocol Buffer 3 EnumDescriptorProto';
}
export interface MessageTypeDefinition<In, Out> extends ProtobufTypeDefinition {
  format: 'Protocol Buffer 3 DescriptorProto';
  deserialize: Deserialize<Out>;
  serialize: Serialize<In>;
}
export enum IdempotencyLevel {
  IDEMPOTENT = 'IDEMPOTENT',
  NO_SIDE_EFFECTS = 'NO_SIDE_EFFECTS',
  IDEMPOTENCY_UNKNOWN = 'IDEMPOTENCY_UNKNOWN'
}
export interface NamePart { is_extension: boolean; name_part: string }
export type UninterpretedOption = {
  name?: NamePart[];
  positive_int_value?: number;
  negative_int_value?: number;
  double_value?: number;
  identifier_value?: string;
  aggregate_value?: string;
  string_value?: string;
};
export interface MethodOptions extends Record<string, unknown> {
  uninterpreted_option: UninterpretedOption[];
  idempotency_level: IdempotencyLevel;
  deprecated: boolean;
}
export interface MethodDefinition<Req, Res, DecodedReq = Req, DecodedRes = Res> {
  options: MethodOptions;
  originalName?: string;
  path: string;
  requestType: MessageTypeDefinition<Req, DecodedReq>;
  requestStream: boolean;
  requestSerialize: Serialize<Req>;
  requestDeserialize: Deserialize<DecodedReq>;
  responseType: MessageTypeDefinition<Res, DecodedRes>;
  responseStream: boolean;
  responseSerialize: Serialize<Res>;
  responseDeserialize: Deserialize<DecodedRes>;
}
export interface ServiceDefinition { [rpc: string]: MethodDefinition<object, object> }
export type AnyDefinition = EnumTypeDefinition | ServiceDefinition | MessageTypeDefinition<object, object>;
export interface PackageDefinition { [qualifiedName: string]: AnyDefinition }
type Input = string | string[];
export function load(paths: Input, options?: Options): Promise<PackageDefinition>;
export function loadSync(paths: Input, options?: Options): PackageDefinition;
export function fromJSON(schema: INamespace, options?: Options): PackageDefinition;
export function loadFileDescriptorSetFromBuffer(input: Uint8Array, options?: Options): PackageDefinition;
export function loadFileDescriptorSetFromObject(input: Parameters<typeof FileDescriptorSet.fromObject>[0], options?: Options): PackageDefinition;
