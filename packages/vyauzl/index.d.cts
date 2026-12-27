export interface Options {
  autoClose?: boolean;
  lazyEntries?: boolean;
  decodeStrings?: boolean;
  strictFileNames?: boolean;
}
export interface StreamOptions {
  start?: number;
  end?: number;
  decodeFileData?: boolean;
  decompress?: boolean;
}
export interface ExtraField {
  id: number;
  data: Uint8Array;
}
export interface EntryStream extends AsyncIterable<Uint8Array> {
  readonly destroyed: boolean;
  on(event: "data", fn: (data: Uint8Array) => void): this;
  on(event: string, fn: (...args: any[]) => void): this;
  once(event: string, fn: (...args: any[]) => void): this;
  pipe<D extends { write(data: Uint8Array): unknown }>(
    dest: D,
    options?: { end?: boolean },
  ): D;
  destroy(error?: Error): this;
  resume(): this;
  pause(): this;
}
type Text = string | Uint8Array;
export class Entry<T extends Text = string> {
  readonly fileName: T;
  readonly fileComment: T;
  readonly comment: T;
  readonly fileNameRaw: Uint8Array;
  readonly fileCommentRaw: Uint8Array;
  readonly extraFieldRaw: Uint8Array;
  readonly extraFields: ExtraField[];
  readonly fileNameLength: number;
  readonly fileCommentLength: number;
  readonly extraFieldLength: number;
  readonly crc32: number;
  readonly compressedSize: number;
  readonly uncompressedSize: number;
  readonly generalPurposeBitFlag: number;
  readonly compressionMethod: number;
  readonly relativeOffsetOfLocalHeader: number;
  readonly lastModFileDate: number;
  readonly lastModFileTime: number;
  readonly versionMadeBy: number;
  readonly versionNeededToExtract: number;
  readonly internalFileAttributes: number;
  readonly externalFileAttributes: number;
  isEncrypted(): boolean;
  isCompressed(): boolean;
  canDecodeFileData(): boolean;
  getLastModDate(): Date;
}
type Callback<T> = (error: Error | null, result?: T) => void;
export class ZipFile<T extends Text = string> {
  private constructor();
  readonly entryCount: number;
  readonly entriesRead: number;
  readonly comment: T;
  readonly isOpen: boolean;
  readonly lazyEntries: boolean;
  readonly autoClose: boolean;
  readonly decodeStrings: boolean;
  readonly strictFileNames: boolean;
  readEntry(): void;
  eachEntry(): AsyncIterableIterator<Entry<T>>;
  close(): void;
  openReadStream(entry: Entry<T>, cb: Callback<EntryStream>): void;
  openReadStream(
    entry: Entry<T>,
    opts: StreamOptions | null,
    cb: Callback<EntryStream>,
  ): void;
  openReadStreamPromise(
    entry: Entry<T>,
    options?: StreamOptions,
  ): Promise<EntryStream>;
  on(event: "entry", fn: (entry: Entry<T>) => void): this;
  on(event: "error", fn: (error: Error) => void): this;
  on(event: "end" | "close", fn: () => void): this;
  once(event: "entry", fn: (entry: Entry<T>) => void): this;
  once(event: "error", fn: (error: Error) => void): this;
  once(event: "end" | "close", fn: () => void): this;
}
type Output<O> = O extends null
  ? string
  : O extends { decodeStrings: false }
    ? Uint8Array
    : O extends Options
      ? "decodeStrings" extends keyof O
        ? false extends O["decodeStrings"]
          ? Text
          : string
        : string
      : string;
interface Open<I> {
  (input: I, cb: Callback<ZipFile>): void;
  <const O extends Options | null>(
    input: I,
    opts: O,
    cb: Callback<ZipFile<Output<O>>>,
  ): void;
}
interface AsyncOpen<I> {
  (input: I): Promise<ZipFile>;
  <const O extends Options | null>(
    input: I,
    opts: O,
  ): Promise<ZipFile<Output<O>>>;
}
export const open: Open<string | Uint8Array>,
  fromFd: Open<number>,
  fromBuffer: Open<ArrayBufferView>;
export const openPromise: AsyncOpen<string | Uint8Array>,
  fromFdPromise: AsyncOpen<number>,
  fromBufferPromise: AsyncOpen<ArrayBufferView>;
export function parseExtraFields(raw: Uint8Array): ExtraField[];
export function validateFileName(name: string): string | null;
