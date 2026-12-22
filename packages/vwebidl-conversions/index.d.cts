interface Options {
  context?: string;
  globals?: {
    Number: NumberConstructor;
    String: StringConstructor;
    TypeError: TypeErrorConstructor;
  };
}
type Convert<T, Flags = {}> = (value: unknown, options?: Options & Flags) => T;
type Integer = Convert<number, { enforceRange?: boolean; clamp?: boolean }>;
type Text = Convert<string, { treatNullAsEmptyString?: boolean }>;
type View<T> = Convert<T, { allowShared?: boolean; allowResizable?: boolean }>;
interface Conversions {
  any<T>(value: T, options?: Options): T;
  undefined: Convert<undefined>;
  boolean: Convert<boolean>;
  byte: Integer;
  octet: Integer;
  short: Integer;
  "unsigned short": Integer;
  long: Integer;
  "unsigned long": Integer;
  "long long": Integer;
  "unsigned long long": Integer;
  DOMTimeStamp: Integer;
  double: Convert<number>;
  "unrestricted double": Convert<number>;
  float: Convert<number>;
  "unrestricted float": Convert<number>;
  DOMString: Text;
  USVString: Text;
  ByteString: Text;
  object: Convert<object>;
  ArrayBuffer: Convert<ArrayBuffer, { allowResizable?: boolean }>;
  SharedArrayBuffer: Convert<SharedArrayBuffer, { allowResizable?: boolean }>;
  ArrayBufferView: View<ArrayBufferView>;
  BufferSource: View<ArrayBufferLike | ArrayBufferView>;
  DataView: View<DataView>;
  Int8Array: View<Int8Array>;
  Int16Array: View<Int16Array>;
  Int32Array: View<Int32Array>;
  Uint8Array: View<Uint8Array>;
  Uint16Array: View<Uint16Array>;
  Uint32Array: View<Uint32Array>;
  Uint8ClampedArray: View<Uint8ClampedArray>;
  Float32Array: View<Float32Array>;
  Float64Array: View<Float64Array>;
}
declare const conversions: Conversions;
export = conversions;
