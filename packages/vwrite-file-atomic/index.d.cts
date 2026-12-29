declare function write(
  file: string,
  data: write.Data,
  options?: write.Options | string | null,
): Promise<void>;
declare function write<T>(
  file: string,
  data: write.Data,
  callback: write.Callback<T>,
): Promise<Awaited<T>>;
declare function write<T>(
  file: string,
  data: write.Data,
  options: write.Options | string | null,
  callback: write.Callback<T>,
): Promise<Awaited<T>>;
declare namespace write {
  type Data = string | ArrayBufferView;
  type Callback<T = void> = (error?: Error & { code?: string }) => T;
  interface Options {
    mode?: number | false;
    chown?: { uid: number; gid: number } | false;
    encoding?: string | null;
    fsync?: boolean;
    tmpfileCreated?: (file: string) => void;
  }
  function sync(
    file: string,
    data: Data,
    options?: Options | string | null,
  ): void;
}
export = write;
