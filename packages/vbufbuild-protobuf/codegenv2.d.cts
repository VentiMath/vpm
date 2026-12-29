import type { Message, Descriptor } from "./index.cjs";
export interface GenEnum {
  readonly kind: "enum";
  readonly typeName: string;
  readonly name: string;
  readonly values: readonly { name: string; number: number }[];
}
export interface GenFile {
  readonly kind: "file";
  readonly name: string;
  readonly messages: readonly Descriptor[];
  readonly enums: readonly GenEnum[];
}
export type GenMessage<T extends Message = Message> = Descriptor<T>;
export function fileDesc(base64: string): GenFile;
export function messageDesc<T extends Message = Message>(
  file: GenFile,
  index: number,
  ...path: number[]
): GenMessage<T>;
export function enumDesc(
  file: GenFile,
  index: number,
  ...path: number[]
): GenEnum;
