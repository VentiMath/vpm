export interface Message {
  readonly $typeName: string;
  $unknown?: { no: number; wireType: number; data: Uint8Array }[];
}
export interface Descriptor<T extends Message = Message> {
  readonly kind: "message";
  readonly typeName: string;
  readonly name: string;
  readonly fields: readonly {
    name: string;
    localName: string;
    number: number;
    fieldKind: string;
  }[];
  readonly __message?: T;
}
type Init<T> = T extends Uint8Array
  ? T
  : T extends readonly (infer V)[]
    ? Init<V>[]
    : T extends Message
      ? { [K in Exclude<keyof T, "$typeName" | "$unknown">]?: Init<T[K]> }
      : T extends object
        ? { [K in keyof T]: Init<T[K]> }
        : T;
export function create<T extends Message>(
  schema: Descriptor<T>,
  init?: Init<NoInfer<T>>,
): T;
export function toBinary<T extends Message>(
  schema: Descriptor<T>,
  message: NoInfer<T>,
  options?: { writeUnknownFields?: boolean },
): Uint8Array;
export function fromBinary<T extends Message>(
  schema: Descriptor<T>,
  input: Uint8Array,
  options?: { readUnknownFields?: boolean },
): T;
