declare function crc32(
  input: crc32.Input,
  previous?: crc32.Seed,
): crc32.Checksum;
declare namespace crc32 {
  type Input = string | ArrayBufferView | number;
  type Seed = number | ArrayBufferView | null;
  interface Checksum extends Uint8Array {
    readInt32BE(offset?: number): number;
    readUInt32BE(offset?: number): number;
    toString(encoding?: string, start?: number, end?: number): string;
  }
  function signed(input: Input, previous?: Seed): number;
  function unsigned(input: Input, previous?: Seed): number;
}
export = crc32;
